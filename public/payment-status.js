(() => {
 const id=new URLSearchParams(location.search).get('purchase'),state=document.getElementById('purchase-state'),check=document.getElementById('purchase-check'),resume=document.getElementById('purchase-resume'),pdf=document.getElementById('purchase-pdf'),receipt=document.getElementById('purchase-receipt');let busy=false,attempts=0,timer;
 if(!/^[a-f0-9-]{36}$/i.test(id??'')){state.textContent='Open the payment-status link from your Astrovaish order.';check.hidden=true;return;}
 document.getElementById('purchase-reference').textContent='Purchase reference: '+id;document.getElementById('purchase-help').href='mailto:contact@astrovaish.com?subject='+encodeURIComponent('Payment support: '+id);resume.href='/reports?purchase='+encodeURIComponent(id);receipt.href='/api/birth-reports/purchases/'+id+'/receipt';
 async function update(){if(busy)return;clearTimeout(timer);busy=true;check.disabled=true;
  try{const response=await fetch('/api/birth-reports/purchases/'+id,{cache:'no-store'});const result=await response.json();if(response.status===401){state.textContent='Verify your Astrovaish account to see this private order.';resume.hidden=false;return;}if(!response.ok)throw new Error(result.error??'This order could not be checked.');
   resume.hidden=pdf.hidden=receipt.hidden=true;
   if(result.status==='checkout'){state.textContent='This order is awaiting payment. Resume this same order to avoid creating another one.';document.getElementById('purchase-details').textContent=result.title+' · '+new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'}).format(result.amount/100)+' · inclusive of taxes';resume.hidden=false;}
   else if(result.status==='payment_pending'){state.textContent='Payment confirmation is pending. Check again before paying.';}
   else if(result.status==='report_pending'){state.textContent='Payment is confirmed. Your report is being prepared and will appear in My reports.';receipt.hidden=false;}
   else if(result.status==='ready'){state.textContent='Payment is confirmed and your PDF is ready.';pdf.href=result.download??'/api/birth-reports/'+result.id+'/download';pdf.hidden=receipt.hidden=false;}
   else state.textContent='Your order is being checked.';
   if(['payment_pending','report_pending'].includes(result.status)&&attempts++<24)timer=setTimeout(update,5000);
  }catch(error){state.textContent=error.message+' Keep this reference for support.';}finally{busy=false;check.disabled=false;}
 }
 check.addEventListener('click',update);update();
})();
