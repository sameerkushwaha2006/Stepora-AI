// Small on-device nearest-neighbour index. Only authored examples enter the corpus.
type Goal = {name:string; target:string; phrases:string};
const goals:Goal[]=[
  {name:'High contrast',target:'Enable · High contrast',phrases:'high contrast|हाई कॉन्ट्रास्ट|হাই কনট্রাস্ট'},
  {name:'Reduced motion',target:'Enable · Reduced motion',phrases:'reduced motion|reduce motion|कम एनीमेशन|কম অ্যানিমেশন'},
  {name:'Accessibility',target:'Accessibility',phrases:'accessibility|accessibility settings|ease of access|सुगम्यता|एक्सेसिबिलिटी|অ্যাক্সেসিবিলিটি'},
  {name:'Language',target:'Language',phrases:'language|language settings|choose language|bhasha|भाषा|ভাষা'},
  {name:'Help',target:'Help',phrases:'help|help center|help centre|support center|madad|मदद|সাহায্য'},
  {name:'Filters',target:'Filters',phrases:'filters|filter|show filters|search filters|filter options|फ़िल्टर|फिल्टर|ফিল্টার'},
  {name:'Dark mode',target:'Dark',phrases:'dark|dark mode|night theme|dark theme|night mode|black background|kaala background|डार्क मोड|काला बैकग्राउंड|नाइट मोड|ডার্ক মোড|কালো থিম|রাতের থিম'},
  {name:'Light mode',target:'Light',phrases:'light|light mode|day theme|light theme|white background|safed background|day mode|लाइट मोड|सफेद बैकग्राउंड|সাদা থিম|লাইট মোড'},
  {name:'Grid view',target:'Grid',phrases:'grid|grid view|tile view|show tiles|cards layout|photo grid|ग्रिड व्यू|टाइल्स|গ্রিড ভিউ|কার্ড ভিউ'},
  {name:'List view',target:'List',phrases:'list|list view|show rows|list layout|सूची|लिस्ट व्यू|তালিকা|লিস্ট ভিউ'},
  {name:'Scholarship application',target:'Apply',phrases:'scholarship|student grant|education grant|student funding|financial aid|apply for scholarship|chatravriti|scholarship ka form|छात्रवृत्ति|स्कॉलरशिप|ছাত্রবৃত্তি|স্কলারশিপ|বৃত্তির আবেদন'},
  {name:'District selection',target:'District',phrases:'district|choose district|zila|jila|जिला|ज़िला|জেলা'},
  {name:'Programme selection',target:'Programme',phrases:'programme|program|course|degree|कोर्स|पाठ्यक्रम|কোর্স'},
  {name:'Year of study',target:'Year',phrases:'study year|college year|academic year|वर्ष|साल|বর্ষ|শিক্ষাবর্ষ'},
  {name:'Application preview',target:'Preview',phrases:'review application|check application|preview form|form preview|आवेदन देखें|फॉर्म देखें|আবেদন দেখুন'}
];
const words=(s:string)=>s.normalize('NFC').toLowerCase().match(/[\p{L}\p{N}\p{M}]+/gu)??[];
const corpus=goals.flatMap(goal=>goal.phrases.split('|').map(p=>({goal,terms:new Set(words(p))})));
const frequency=new Map<string,number>();
for(const {terms} of corpus)for(const word of terms)frequency.set(word,(frequency.get(word)??0)+1);
const weight=(word:string)=>Math.log((1+corpus.length)/(1+(frequency.get(word)??0)))**2;
const mass=(terms:Set<string>)=>Array.from(terms).reduce((n,w)=>n+weight(w),0);
const index=corpus.map(row=>({...row,size:mass(row.terms)}));
const filler=new Set(words('how can i do you turn on enable change switch get to the please a my in use want make set for kaise kya karu kare karen lagaye lagao chahiye mujhe hai ko mein me ka ki khole batao badle badal kholo बदलें खोलें বদলাব খুলুন कैसे करें चालू लगाएं करना है कैसे देखूं दिखाएं কীভাবে কিভাবে করব করুন চাই'));
export function infer(query:string){
  const tokens=words(query);
  if(tokens.some(w=>['not','never','no','disable','off','remove','stop','without','nahi','mat','नहीं','बंद','বন্ধ','না'].includes(w)))return;
  const terms=new Set(tokens.filter(w=>!filler.has(w)));
  if(!terms.size || !Array.from(terms).some(w=>frequency.has(w)))return;
  const total=mass(terms);
  const scores=new Map<Goal,number>();
  for(const sample of index){
    let shared=0;
    for(const w of sample.terms)if(terms.has(w))shared+=weight(w);
    const similarity=shared/Math.sqrt(total*sample.size);
    scores.set(sample.goal,Math.max(scores.get(sample.goal)??0,similarity));
  }
  const [first,second]=[...scores].sort((a,b)=>b[1]-a[1]);
  if(first[1]>=0.56 && first[1]-second[1]>=0.14)return first[0];
}
// Compare both endpoints using only reviewed labels supplied by validated guide cards.
const toolbarGoals = new Set(['Dark','Light','Grid','List','Accessibility','Language','Help','Filters','Enable · High contrast','Enable · Reduced motion']);
const authored=new Set(goals.flatMap(goal=>goal.phrases.split('|')));
export function toolbarGoal(label:string){
  // A closing or disabling action cannot satisfy a positive goal.
  if(toolbarGoals.has(label))return label;
  label=label.replace(/^(Enable|Open|Link) · /,'');
  // A shared word such as Options cannot establish a button's purpose.
  if(!authored.has(label.toLowerCase()))return;
  const goal=infer(label);
  return goal && toolbarGoals.has(goal.target) ? goal.target : undefined;
}
type Guide={title:string;steps:string[];link?:string};
export function findGuides<T extends Guide>(cards:T[],input:string,smart:boolean){
  const query=input.trim().toLowerCase();
  const matches=cards.filter(c=>[c.title,...c.steps].join(' ').toLowerCase().includes(query));
  if(!smart||matches.length||query.length>160)return {matches,reason:''};
  const goal=infer(query);
  if(!goal)return {matches,reason:''};
  const found=cards.filter(c=>c.link?c.steps.includes(goal.target):c.steps.at(-1)===goal.target || toolbarGoal(c.steps.at(-1)??'')===goal.target);
  return {matches:found,reason:found.length?'Suggested for “'+goal.name+'” · matched step “'+goal.target+'”':''};
}
