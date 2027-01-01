export const funnelEvents=new Set(['client_error','landing','goal_chip_click','report_card_view','report_select','sample_view','sample_open','free_report_start','free_report_complete','free_form_start','free_form_complete','teaser_view','order_review','pay_click','payment_callback','payment_success','payment_fail','report_ready','report_download','chat_start','topup_click','topup_success','web_vital']);
const reports=new Set(['basic-horoscope','basic-matching','matching','wealth','marriage','doshas-remedies','horoscope-2027','vedic-life']);
export function cleanFunnelEvent(input){
 if(!input||!funnelEvents.has(input.event))return null;
 const result={event:input.event,route:['/','/reports','/chat','/predictions','other'].includes(input.route)?input.route:'other'};
 if(reports.has(input.report))result.report=input.report;
 if(['en','ta','hi','ml','te'].includes(input.language))result.language=input.language;
 if(['south','north'].includes(input.chartStyle))result.chartStyle=input.chartStyle;
 if(input.event==='web_vital'&&['LCP','CLS'].includes(input.metric)&&Number.isFinite(input.value)&&input.value>=0&&input.value<=300000){result.metric=input.metric;result.value=input.value;}
 return result;
}
export function createRateGate(){const records=new Map();return function(key,{limit=30,windowMs=60000,now=Date.now()}={}){for(const [id,value]of records)if(value.until<=now)records.delete(id);const old=records.get(key);if(!old&&records.size>=4096)return false;if(old?.count>=limit)return false;records.set(key,{count:(old?.count??0)+1,until:old?.until??now+windowMs});return true;};}
export function logFunnel(event){console.info(JSON.stringify({type:'astrovaish_funnel',...event}));}
