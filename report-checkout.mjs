import {embedReportLatin} from './report-body-fonts.mjs';
import {randomUUID} from 'node:crypto';
import {reportPurchases,walletStore,usingPersistentAccounts} from './auth.mjs';
import {createIllustratedReportSample} from './illustrated-reports.mjs';
import {PDFDocument,  rgb} from 'pdf-lib';
import {findOrderPayment, paymentMatches, recoverOrCreateOrder} from './razorpay.mjs';

export async function openReportPurchase(config,details) {
  let purchase = await reportPurchases.reserve({id:randomUUID(),keyId:config.keyId,...details});
  if (purchase.refunded || purchase.paymentId) return purchase;
  const previousOrder = Boolean(purchase.orderId);
  if (!previousOrder) {
    if (!await reportPurchases.claimOrder(purchase.id)) return purchase;
    let orderId;
    try { orderId = await recoverOrCreateOrder(config,purchase); }
    finally { await reportPurchases.finishOrder(purchase.id,orderId ?? null); }
    purchase = await reportPurchases.owned(purchase.id,purchase.userId);
    if (!purchase) throw new Error('Sign in again to continue.');
  }
  if (previousOrder) {
    const payment = await findOrderPayment(config,purchase);
    if (payment) return applyReportPayment(purchase,payment);
  }
  return purchase;
}

export async function applyReportPayment(purchase,payment) {
  if (!paymentMatches(purchase,payment)) return purchase;
  if (payment.status==='refunded' || payment.amount_refunded>=payment.amount) {
    await reportPurchases.recordRefund(purchase.id,payment.id);
    if(usingPersistentAccounts())await walletStore.revokeReportBonus(purchase);
    return {...purchase,refunded:true};
  }
  if (payment.status==='captured' && payment.captured===true) {
    const captured=await reportPurchases.recordCapture(purchase.id,payment.id) ?? {...purchase,refunded:true};
    if(!captured.refunded&&usingPersistentAccounts())await walletStore.grantReportBonus(captured);
    return captured;
  }
  return {...purchase,paymentPending:payment.status==='authorized'};
}

export async function checkoutSamplePdf(purchase,title) {
  const doc = await createIllustratedReportSample(purchase.report,purchase.language,purchase.chartLayout);
  const font = await embedReportLatin(doc,{bold:true});
  for (const page of doc.getPages()) {
    page.drawText('TEST MODE SAMPLE  |  No payment was collected',{
      x:52,y:page.getHeight()-29,size:8,font,color:rgb(.48,.31,.12)
    });
  }
  doc.setTitle('Astrovaish Test Mode — '+title);
  return Buffer.from(await doc.save());
}
