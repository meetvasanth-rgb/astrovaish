// One price ladder for rendering, checkout, receipts and launch migration. Amounts are paise.
export const launchPriceVersion = 'launch-report-ladder-v1';
export const launchPrices = Object.freeze({'basic-horoscope':0,'basic-matching':0,matching:19900,wealth:29900,marriage:29900,'doshas-remedies':19900,'horoscope-2027':49900,'vedic-life':69900});
export const bundleReports = new Set(['horoscope-2027','vedic-life']);
export const reportBonusMinutes = 10;
export function effectivePrice(item,saved,env=process.env) {
  if (saved) return saved;
  const name=item.replace(/^test:/,'');
  const prefix=item.startsWith('test:')?'RAZORPAY_TEST_PRICE_':'REPORT_PRICE_';
  const configured=env[prefix+name.toUpperCase().replaceAll('-','_')];
  const amount=configured===undefined?launchPrices[name]??0:Math.round(Number(configured)*100);
  return {regularPaise:Number.isSafeInteger(amount)&&amount>=0&&amount<=2147483647?amount:0,offerPaise:null};
}
export async function migrateLaunchPrices(pool) {
  const client=await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('CREATE TABLE IF NOT EXISTS astrovaish_launch_migrations (version text PRIMARY KEY,applied_at timestamptz NOT NULL DEFAULT now())');
    const {rowCount}=await client.query('INSERT INTO astrovaish_launch_migrations(version) VALUES($1) ON CONFLICT DO NOTHING RETURNING version',[launchPriceVersion]);
    if(rowCount) for(const [report,amount] of Object.entries(launchPrices)) {
      if(!amount) continue;
      for(const item of [report,'test:'+report]) await client.query(`INSERT INTO astrovaish_prices(item,regular_paise,offer_paise) VALUES($1,$2,NULL)
        ON CONFLICT(item) DO UPDATE SET regular_paise=EXCLUDED.regular_paise,offer_paise=NULL`,[item,amount]);
    }
    await client.query('COMMIT');
  } catch(error) {await client.query('ROLLBACK');throw error;} finally {client.release();}
}
