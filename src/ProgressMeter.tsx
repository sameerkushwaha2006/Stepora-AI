import type {Language} from './steps';

export function ProgressMeter({count,total,lang}:{count:number;total:number;lang:Language}){
  if(!total)return null;
  const completed=Math.min(count,total);
  const label=lang==='hi'?total+' में से '+completed+' चरण पूरे':
    lang==='bn'?total+'টির মধ্যে '+completed+'টি ধাপ শেষ':
    completed+' of '+total+' steps completed';
  return <div lang={lang} style={{margin:'10px 0',fontSize:13,fontWeight:600}}>
    <div>{label}</div>
    <progress aria-label={label} value={completed} max={total}
      style={{display:'block',width:'100%',height:10,accentColor:'#643dd3',marginTop:4}}/>
  </div>;
}

const help={
  en:['Return to the starting view and retry.','Return to the view after “%” and retry.','Several controls match. Close extra menus or panels and retry.','Check the new wording. Confirm only if the action means the same thing.'],
  hi:['पहली स्क्रीन पर लौटकर फिर जाँचें।','“%” के बाद वाली स्क्रीन पर लौटकर फिर जाँचें।','कई बटन मिले। अतिरिक्त मेन्यू बंद करके फिर जाँचें।','नया नाम ध्यान से पढ़ें। काम वही हो तभी पुष्टि करें।'],
  bn:['শুরুর পৃষ্ঠায় ফিরে আবার দেখুন।','“%” এর পরের পৃষ্ঠায় ফিরে আবার দেখুন।','একাধিক বোতাম মিলেছে। অতিরিক্ত মেনু বন্ধ করে আবার দেখুন।','নতুন নামটি পড়ুন। কাজ একই হলে তবেই নিশ্চিত করুন।']
};
export function recovery(lang:Language,count:number,previous?:string){
  return help[lang][count>1?2:count===1?3:previous?1:0].replace('%',previous??'');
}
