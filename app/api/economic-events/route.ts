import { NextResponse } from "next/server";
export const revalidate = 3600;
type Release = { id:number; name:string };
type DateItem = { date:string };
type Obs = { date:string; value:string };
const MATCH = [
 { re:/consumer price index/i, name:"CPI", impact:"HIGH", category:"INFLATION", note:"Check headline and core inflation; a hot surprise can lift yields and pressure NQ." },
 { re:/employment situation/i, name:"NFP · Employment Situation", impact:"HIGH", category:"LABOR", note:"Read payrolls, unemployment and average hourly earnings together." },
 { re:/producer price index/i, name:"PPI", impact:"MEDIUM", category:"INFLATION", note:"Producer prices can shift near-term inflation expectations." },
 { re:/personal income and outlays/i, name:"PCE Inflation", impact:"HIGH", category:"INFLATION", note:"Focus on core PCE, the Fed's preferred inflation gauge." },
 { re:/gross domestic product/i, name:"GDP", impact:"MEDIUM", category:"GROWTH", note:"Check whether this is the advance, second or third estimate." }
] as const;
const FOMC = [
 ["2027-01-27","FOMC rate decision","HIGH"],["2027-03-17","FOMC rate decision · SEP","HIGH"],
 ["2027-04-28","FOMC rate decision","HIGH"],["2027-06-09","FOMC rate decision · SEP","HIGH"],
 ["2027-07-28","FOMC rate decision","HIGH"],["2027-09-15","FOMC rate decision · SEP","HIGH"],
 ["2027-10-27","FOMC strategy meeting · no rate decision expected","MEDIUM"],
 ["2027-11-17","FOMC rate decision","HIGH"]
] as const;
async function fred<T>(path:string,key:string):Promise<T>{
 const u=new URL("https://api.stlouisfed.org/fred/"+path);u.searchParams.set("api_key",key);u.searchParams.set("file_type","json");
 const r=await fetch(u.toString(),{next:{revalidate:3600}});if(!r.ok)throw new Error("FRED returned "+r.status+" for "+path);return r.json() as Promise<T>;
}
export async function GET(){
 const key=process.env.FRED_API_KEY?.trim();if(!key||key.length!==32)return NextResponse.json({error:"FRED_API_KEY is missing or invalid."},{status:503});
 try{
  const today=new Date().toISOString().slice(0,10);
  const releases=await fred<{releases:Release[]}>("releases?limit=1000",key);
  const selected=releases.releases.map(release=>({release,config:MATCH.find(x=>x.re.test(release.name))})).filter((x):x is {release:Release;config:typeof MATCH[number]}=>Boolean(x.config));
  const groups=await Promise.all(selected.map(async({release,config})=>{
   const p=new URLSearchParams({release_id:String(release.id),realtime_start:today,realtime_end:"9999-12-31",include_release_dates_with_no_data:"true",sort_order:"asc",limit:"20"});
   const data=await fred<{release_dates:DateItem[]}>(`release/dates?${p.toString()}`,key);
   return (data.release_dates||[]).filter(x=>x.date>=today).map(x=>({id:`fred-${release.id}-${x.date}`,date:x.date,timeET:"08:30",name:config.name,impact:config.impact,category:config.category,note:config.note,source:"FRED",url:"https://fred.stlouisfed.org/releases"}));
  }));
  const fomc=FOMC.filter(([date])=>date>=today).map(([date,name,impact])=>({id:"fomc-"+date,date,timeET:"14:00",name,impact,category:"FED",note:name.includes("strategy")?"Strategy meeting; no rate decision or policy statement is expected.":"Watch the policy statement, rate decision, press conference and any SEP/dot-plot revisions.",source:"Federal Reserve",url:"https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm"}));
  const events=[...groups.flat(),...fomc].sort((a,b)=>a.date.localeCompare(b.date)||a.timeET.localeCompare(b.timeET)).slice(0,18);
  const defs=[{id:"CPIAUCSL",label:"Headline CPI",unit:"index",context:"Consumer price level"},{id:"CPILFESL",label:"Core CPI",unit:"index",context:"CPI excluding food and energy"},{id:"PCEPI",label:"Headline PCE",unit:"index",context:"Personal consumption prices"},{id:"PCEPILFE",label:"Core PCE",unit:"index",context:"Fed-preferred core inflation gauge"},{id:"PAYEMS",label:"Nonfarm Payrolls",unit:"thousands",context:"Employment level"},{id:"UNRATE",label:"Unemployment Rate",unit:"%",context:"Labor-market slack"},{id:"CES0500000003",label:"Avg. Hourly Earnings",unit:"$",context:"Wage inflation · private sector"},{id:"GDPC1",label:"Real GDP",unit:"billions",context:"Inflation-adjusted output"}];
  const indicators=await Promise.all(defs.map(async item=>{try{
   const p=new URLSearchParams({series_id:item.id,sort_order:"desc",limit:"2"});const d=await fred<{observations:Obs[]}>(`series/observations?${p.toString()}`,key);
   const v=(d.observations||[]).filter(x=>x.value!=="."&&Number.isFinite(Number(x.value)));
   if(!v.length)return {...item,latest:null,previous:null,change:null,date:null};
   const latest=Number(v[0].value),previous=v[1]?Number(v[1].value):null;
   return {...item,latest,previous,change:previous===null?null:latest-previous,date:v[0].date};
  }catch{return {...item,latest:null,previous:null,change:null,date:null};}}));
  return NextResponse.json({events,indicators,updatedAt:new Date().toISOString(),note:"Release dates from FRED; FOMC dates from the Federal Reserve. Free official sources do not provide consensus forecasts, so forecast values are not invented."});
 }catch(e){return NextResponse.json({error:e instanceof Error?e.message:"Economic calendar unavailable"},{status:502});}
}