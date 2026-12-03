// Shared calculations and classification from the funding draft (48e6574).
import { readMoney } from './echo-layer.ts';
import { readRegionContext } from './region-reader.ts';
import { roiFundingSubject, roiAnalystReportWords } from './roi-scope.ts';
import * as rules from './roi-funding-config.ts';

type Args = Record<string, unknown>;
export interface FundingMoney {value:number|undefined; currency:string; marked:boolean; raw:string}
const text = (x:unknown):string => typeof x==='string' ? x.trim() : '';
const code = (s:string):string => /^(?:Rs\.?|INR|₹)$/i.test(s)?'INR': /^(?:\$|USD)$/i.test(s)?'USD': /^(?:£|GBP)$/i.test(s)?'GBP':/^(?:€|EUR)$/i.test(s)?'EUR':/^(?:S\$|SGD)$/i.test(s)?'SGD':/^AED$/i.test(s)?'AED':'';
/** The page mirrors this small rule; a shared input list checks parity. No conversion. */
export function readFundingMoney(value:unknown, currency=''):FundingMoney {
 const raw=String(value??'').trim().replace(/\\(?=\$)/g,'');
 const mark=raw.match(/Rs\.?|INR|₹|S\$|SGD|AED|USD|GBP|EUR|\$|£|€/i);
 const normal=raw.replace(/\bGBP\b/i,'£').replace(/\bEUR\b/i,'€');
 const unsigned=normal.replace(/-\s*(?=\d)/,'');
 const parsed=readMoney(mark?unsigned:'USD '+unsigned,true);
 const valid=/^(?:(?:Rs\.?|INR|₹|S\$|SGD|AED|USD|GBP|EUR|\$|£|€)\s*)?-?\d[\d,]*(?:\.\d+)?\s*(?:lakh|crore|million|billion|thousand|k|m)?$/i.test(raw);
 return {value:valid && parsed ? parsed.value * (/-\s*\d/.test(raw)?-1:1):undefined,currency:mark?code(mark[0]):/\b(?:lakh|crore)\b/i.test(raw)?'INR':code(currency),marked:!!mark||/\b(?:lakh|crore)\b/i.test(raw),raw};
}
export function fundingMoney(value:number,currency:string,derived=true):string {
 const n=derived?Math.round(value):value;
 if(currency==='INR') {
  if(Math.abs(n)>=1e7)return `Rs ${Number((n/1e7).toFixed(2))} crore`;
  if(Math.abs(n)>=1e5)return `Rs ${Number((n/1e5).toFixed(2))} lakh`;
  return 'Rs '+n.toLocaleString('en-IN',{maximumFractionDigits:derived?0:20});
 }
 const symbols:Record<string,string>={USD:'$',GBP:'£',EUR:'€',AED:'AED ',SGD:'S$'};
 return (symbols[currency]??'')+n.toLocaleString('en-US',{maximumFractionDigits:derived?0:20});
}
export const fundingMonths = (n:number):number => Math.floor((n+Number.EPSILON)*10+0.5)/10;
const NEGATION=/\b(?:not|no|non|without|never|excluding|except|nor|neither|isn['’]t|aren['’]t|rather than|instead of|other than)\b/i;
export interface FundingClassification {kind:rules.FundingClass; group:string; reason:string; mixed:boolean}
export function classifyFunding(value:string):FundingClassification {
 const subject=/^\s*(?:a |an |the |our )?vendor\b/i.test(value)?value:roiFundingSubject(value);
 // A funder's industry and an audience description cannot turn a programme into a purchase.
 const bought=subject.split(/\b(?:for|targeting|aimed at|sold to|serving)\b/i)[0];
 const paid=/\b(?:paid (?:media|social|search|ads|advertising|campaigns?|acquisition|(?:LinkedIn|Google|Meta)(?: (?:programmes?|programs?|campaigns?|ads))?)|social (?:media )?ads|(?:LinkedIn|Google|Meta) (?:ads|campaigns?)|sponsored posts bought as ads)\b/i.test(bought);
 const hits:{kind:rules.FundingClass;group:string;word:string}[]=[];
 for(const row of rules.CLASS_TABLE) {
  if(paid && row.group==='audience')continue;
  for(const clause of bought.replace(/\bnot (?:only|just|merely)\b/gi,' ').split(/[.;:!?\n,()[\]]+|\bbut\b|\bwhile\b|\bwhereas\b/i)) {
   for(const match of clause.matchAll(row.pattern)) {
    const before=clause.slice(0,match.index);
    const after=clause.slice((match.index??0)+match[0].length);
    if(NEGATION.test(before))continue;
    const people=/\b(?:SDRs?|BDRs?|sales development|outbound team|appointment setting)\b/i.test(clause);
    const purchase=/\b(?:platforms?|tools?|software|licen[cs]es?|seats|subscriptions?|databases?|automation|stack|suite|analytics|attribution|apps?|vendors?)\b/i.test(clause);
    if(row.group==='data' && /^sales engagement$/i.test(match[0]) && people && !purchase)continue;
    if(row.group==='purchase' && /^\s+(?:firm|company|startup|business)\b/i.test(after))continue;
    if(row.group==='sponsorship') {
     if(rules.BOOTH_SPONSORSHIP_CLASS==='direct' && /^sponsoring$/i.test(match[0]) && /^\s+(?:an?\s+)?(?:trade[- ]?show\s+|exhibition\s+)?booth\b/i.test(after))continue;
     if(rules.BOOTH_SPONSORSHIP_CLASS==='direct' && /\b(?:booth|exhibition|trade[- ]?show)\s*$/i.test(before))continue;
     if(/^sponsored posts?$/i.test(match[0]) && /^\s+bought as ads\b/i.test(after))continue;
    }
    hits.push({kind:row.kind,group:row.group,word:match[0]});
   }
  }
 }
 if(roiAnalystReportWords(bought))hits.push({kind:'brand',group:'relations',word:'an analyst report'});
 const priority:rules.FundingClass[]=['enabler','brand','other','long','direct'];
 const chosen=hits.sort((a,b)=>priority.indexOf(a.kind)-priority.indexOf(b.kind))[0];
 return chosen?{kind:chosen.kind,group:chosen.group,reason:chosen.word,mixed:new Set(hits.map(h=>h.kind)).size>1}:{kind:'other',group:'other',reason:'no direct revenue line',mixed:false};
}
const GEO_NAMES:Record<string,string>={'india':'India','middle-east':'Middle East and Africa','southeast-asia':'Southeast Asia','uk':'United Kingdom','north-america':'United States','western-europe':'Western Europe'};
export function fundingGeo(args:Args,explicit:string,currency:string):string {
 if(Object.values(GEO_NAMES).includes(explicit))return explicit;
 const words=[text(args.your_solution),text(args.known_metrics),text(args.current_process)].join(' ');
 if(/\b(?:Africa|Nairobi|Kenya|Nigeria|Lagos|South Africa|Cape Town|Johannesburg)\b/i.test(explicit+' '+words))return 'Middle East and Africa';
 if(/\b(?:Netherlands|Dutch|Germany|German|France|French|Spain|Spanish|Ireland|Irish|Belgium|Belgian|Austria|Austrian|Switzerland|Swiss|Portugal|Portuguese|Italy|Italian|Luxembourg)\b/i.test(explicit+' '+words))return 'Western Europe';
 const regions=readRegionContext({...args,region:explicit}).regions;
 if(regions.length===1)return GEO_NAMES[regions[0].region_id]??'';
 return ({INR:'India',GBP:'United Kingdom',AED:'Middle East and Africa',SGD:'Southeast Asia'} as Record<string,string>)[currency]??'';
}
export function fundingRecovery(start:string,T:number,fy:number|undefined):string {
 const [year,month]=start.split('-').map(Number);const at=new Date(Date.UTC(year,month-1+Math.floor(T),1));
 const label=at.toLocaleDateString('en-GB',{month:'long',year:'numeric',timeZone:'UTC'});
 if(!fy)return `On your figures it is recovered in ${label}. Which month starts your financial year?`;
 const fyYear=(y:number,m:number)=>m>=fy?y:y-1;
 if(fy===4){const first=fyYear(year,month),last=fyYear(at.getUTCFullYear(),at.getUTCMonth()+1);return `Spend starts in FY ${first} to ${String(first+1).slice(-2)}. On your figures it is recovered in ${label}, which is FY ${last} to ${String(last+1).slice(-2)}.`;}
 const ending=(y:number,m:number)=>{const beginning=fyYear(y,m);return new Date(Date.UTC(beginning+1,fy-2,1)).toLocaleDateString('en-GB',{month:'long',year:'numeric',timeZone:'UTC'});};
 return `Spend starts in the financial year ending ${ending(year,month)}. On your figures it is recovered in ${label}, in the financial year ending ${ending(at.getUTCFullYear(),at.getUTCMonth()+1)}.`;
}
const FINANCE:Record<string,string[]>={
 India:['Is the figure before GST, and can we claim the input credit?','For a foreign media or software bill, what tax do we withhold or pay ourselves?'],
 'Middle East and Africa':['Which entity pays, and in which country?','Is VAT on this recoverable for that entity?'],
 'Southeast Asia':['Which entity pays, and in which country?','Is GST or VAT on this recoverable for that entity?'],
 'United Kingdom':['Is the figure before VAT, and is the VAT recoverable?','Do we judge payback on revenue or on gross margin?'],
 'United States':['Does any state sales tax apply to this bill?'],
 'Western Europe':['Is the figure before VAT?','For a supplier in another country, who accounts for the VAT?'],
};

export function fundingFinanceQuestions(region: string): string[] {
  return [
    'How many customers would have come without this spend?',
    'Which financial years contain the spend and the return?',
    ...(FINANCE[region] ?? ['Is the spend before or after recoverable tax?']),
  ];
}

export function requiredAnnualRevenue(spend: number, limitMonths: number): number {
  return 12 * spend / limitMonths;
}

export function wholeCount(requirement: number): number {
  const integer = Math.round(requirement);
  const rounded = Math.abs(requirement - integer) <= Number.EPSILON * Math.abs(requirement) * 4
    ? integer : Math.ceil(requirement);
  return Number.isSafeInteger(rounded) ? rounded : Infinity;
}

export function cacPayback(spend: number, customers: number, annualRevenuePerCustomer: number) {
  if (customers <= 0 || annualRevenuePerCustomer <= 0) return undefined;
  const cac = spend / customers;
  return { cac, months: cac / (annualRevenuePerCustomer / 12) };
}
