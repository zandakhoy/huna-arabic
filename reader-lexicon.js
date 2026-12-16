// Lookup keys only. Keep the original text, its offsets and strict quiz grading intact.
window.readingKey = (E, input, strict = false) => E.norm(String(input ?? '')
  .normalize('NFKC').replace(/[\u061c\u200b-\u200f\u2066-\u2069\ufeff]/gu, '')
  .replace(/[؛،؟۔«»…“”()[\]{}:!.,]/gu,' '), strict).replace(/ٱ/g,'ا');
// Glosses are labels. Preserve named entities and standard titles in these books.
const properNames = new Set(`
аллах коран ислам рамадан египет сирия россия эмираты дагестан судан турция китай швейцария италия африка европа
германия дамаск лондон мекка медина пакистан кавказ иордания америка индия япония великобритания аравия каир
эр-рияд исламабад нью-йорк токио нил кааба муслим дауд аус ауф бакр баз халид анас хасан насир ахмад махмуд
мухаммад хафиз ибрахим исмаил джибриль джабир фейсал фуад нобель зевейл тарик рафик харун аббас зейд зайд
зариф зияд джафар михвар искандар амр умар юсуф хусам хамид имран адам нух вахб хувайлид мутталиб салих
масуд шурайх марьям али зайнаб худа нада аиша амина хайва хадиджа сафия фатима аллям атыйя сезгин
рейнольдс ренато майкл филд вальтер дидат тулун абдуллах абдуль абд абу умм хира бадр ибн всевышний
господь судный пророк посланник
`.trim().split(/\s+/u));
// Match a finite set of declensional endings without changing the source spelling.
function nameInGloss(word) {
  const lower = word.toLowerCase();
  if (properNames.has(lower)) return true;
  const stem = lower.replace(/(?:ами|ями|ому|ему|ого|его|ом|ем|ой|ей|ью|ам|ям|ах|ях|ов|ев|[аеиуяыеёюь])$/u, '');
  return stem !== lower && ['', 'а', 'я', 'ь', 'й', 'ий', 'ый'].some(end => properNames.has(stem + end));
}
const namedStarts = new Set(['Саудовская','Саудовскую','Саудовской','Соединенные','Соединённых','Соединённые',
  'Организация','Объединённых','Благородный','Священный','Пресветлая','Лучезарная','Международная']);
window.readingGlossCase = function (value) {
  return String(value || '').trim().replace(/(^|[;/]\s*|,\s*)([«„"(]*)([А-ЯЁ][а-яё]*(?:-[А-ЯЁа-яё]+)*)(?![А-ЯЁа-яё-])/gu,
    (match, separator, opening, word, offset, full) => {
      const after = full.slice(offset + match.length);
      const isName = nameInGloss(word) ||
        (namedStarts.has(word) && /^\s+["«]?[А-ЯЁ]{1,2}[а-яё-]/u.test(after)) ||
        (/^Аравийск/u.test(word) && /^ полуостров/u.test(after)) ||
        (word === 'Его' && /^ Книг/u.test(after)) ||
        (/^(?:Ал|Аль|Ан|Ас|Аз|Ат)-/u.test(word) && /[А-ЯЁ]/u.test(word.split('-')[1] || ''));
      if (isName) return match;
      return separator + opening + word[0].toLowerCase() + word.slice(1);
    });
};

// Fixed formulas, idioms and compound terms worth learning together.
// Other multiword glosses are used only when a component has no own meaning.
const readingPhrases = new Set(`
السلام عليكم|وعليكم السلام|وعليك السلام|أهلا وسهلا|صباح الخير|إلى اللقاء|مع السلامة|في أمان الله|
ما اسمك|كيف حالك|ماذا بك|من فضلك|لو سمحت|من أين|إلى أين|مع من|من قبل|ولهذا السبب|قبل أمس|
هيا بنا|هيا نذهب|يا ابن عمي|الحمد لله|والحمد لله|سبحان الله|ما شاء الله|إن شاء الله|بإذن الله|
الله المستعان|والله المستعان|عز وجل|باسمك اللهم|بسم الله|وبسم الله|صلى الله عليه وسلم|قال تعالى|
رضي الله عنه|رضي الله عنها|رضي الله عنهما|وفقك الله|وفقه الله|وفقكم الله|يسر الله لك|
تقبل الله|نفع الله بك|أحسن الله إليكم|بارك الله فيك|بارك الله فيكم|شفاك الله|جزاك الله خيرا|جزاكم الله خيرا|
وعلى الرغم من|على الرغم من|وبالرغم من|بالرغم من|ورغم ذلك|رغم ذلك|بعد أن|ومع ذلك|لا بد من|لابد من|ولابد من|
على كل حال|لا عجب|حتى الآن|لا محالة|لا مانع من|من وقت لآخر|من ناحية أخرى|ومن ناحية أخرى|على الأبواب|
يا له من أمر عجيب|يا لها من فكرة طيبة|يا لها من نصيحة طيبة|يا لها من|العطلة على الأبواب|
أغمي علي|وجدت نفسي|أسلوب حياتي|أسلوب حياتك|أخذت مريم تأكل|لا يصح|
ذات الدين|فعليك بذات الدين|فاظفر بذات الدين|تربت يداك|عليك بالصوم|فعليه بالصوم|علي الآن|
أصول الإيمان|الفرض علي|فرض عليك|متفق عليه|بر الوالدين|لا تقتل وقتك|يوم القيامة|
طالب العلم|طلب العلم|لقد رفعت رأسنا|سالما غانما|بين يدي|بين يديه|إلى هناك|
آلام شديدة|بآلام شديدة|ضغط الدم|وضغط الدم|دواء الضغط|ودواء السكري|كامل الدسم|الطعام الأبيض|يقمن صلبه|
الحياة الزوجية|السيرة النبوية|الرسوم المتحركة|وسائل التواصل|ووسائل التواصل|صدقة جارية|
كرة القدم|جواز السفر|وجواز السفر|للترويح عن النفس|الترويح عن النفس|برامج التلفاز|على شاطئ البحر|
ناطحات السحاب|الأمم المتحدة|مقر الأمم المتحدة|هيئة الأمم المتحدة|الولايات المتحدة الأمريكية|
نهر النيل|جزيرة العرب|الجزيرة العربية|دول العالم الثالث|المدينة المنورة|عام الفيل|غار حراء|
الإشارة الضوئية|عند الإشارة الضوئية الثالثة|عن طريق الشبكة الدولية|سيرا على الأقدام|
كلية الهندسة|كلية الطب|كلية الآداب|عميد كلية الآداب|كلية الشريعة|مختبر اللغة|الأدب العربي|والأدب العربي|
العلوم الطبيعية|والعلوم الإنسانية|العصر العباسي|باللغة العربية|ويجب أن|حصل على|اشتكى من|يحافظ على|
كتاب الأذكار|سورة الكهف|ساعة الإجابة|عبد المطلب|أبي طالب|مع أبي بكر|الحسن البصري|يا أبا عمرو|يا أم عمرو|
من بلد إلى بلد|مصري الأصل|الحادية عشرة|خمسة وخمسون|خمسة عشر يوما|ثلاثا وستين سنة|أول مرة|خارج البيت
`.split('|').map(phrase => phrase.trim()));

/* Resolve the meaning of the selected span without using the sentence as a fallback. */
window.createReadingLexicon = function ({B, E, glosses}) {
  const review = window.READING_REVIEW || {};
  const lessons = review[B.courseId] || {};
  const loose = value => window.readingKey(E,value);
  const marked = value => window.readingKey(E,value,true);
  const additions=window.READER_TERMS?.[B.courseId] || {};
  const alignments = window.READER_CONTEXT?.[B.courseId] || {};
  const sentenceKeys=new WeakMap();
  for(const [id,lines] of Object.entries(window.READING||{}))
    lines.forEach((s,n)=>sentenceKeys.set(s,id+':'+n));
  const arabicText = /^[\p{Script=Arabic}\p{M}\s]+$/u;
  const ruKey = value => value.toLowerCase().replace(/ё/g, 'е').replace(/[^\p{L}\d]+/gu, ' ').trim();
  const byId = new Map(B.words.map(w => [w.id, w]));
  const cache = new WeakMap();

  // The key includes the course, lesson and actual sentence object. A local
  // reading must never leak to a homograph in another lesson or textbook.
  const readings = new WeakMap();
  for(const [key, entries] of Object.entries(window.READER_LINES?.[B.courseId]||{})){
    const [id,n]=key.split(':');
    const sentence=window.READING?.[id]?.[Number(n)];
    if(sentence)readings.set(sentence,new Map(entries.map(([form,value])=>[loose(form),value])));
  }

  function compatible(surface, entry) {
    const raw=marked(surface);
    const letters = value => [...value.matchAll(/\p{L}\p{M}*/gu)];
    const current=letters(raw), expected=letters(marked(entry));
    if(current.length!==expected.length)return false;
    return current.every(([letter], i) => {
      const currentMarks=letter.slice(1), expectedMarks=expected[i][0].slice(1);
      const vowel = /[\u064B-\u0650\u0652]/u;
      const a=currentMarks.match(vowel)?.[0], b=expectedMarks.match(vowel)?.[0];
      if(!a || !b || a===b)return true;
      // Case can vary on nouns. Pronouns and conjugated verbs keep the
      // person/gender vowel, even at the end of the last word of a phrase.
      const boundary=raw[current[i].index+letter.length];
      if(boundary && boundary!==' ')return false;
      const stem=loose(raw.slice(0,current[i].index+letter.length)).split(' ').at(-1);
      if(/^(?:[وف]?(?:أنت|كنت|ذهبت|أكلت|شربت|سافرت|فعلت|درست|قلت|رأيت|سمعت|تناولت|حاولت|تحدثت|أردت|حفظت|أخذت))$/.test(stem)
        || (stem.endsWith('ك') && !stem.startsWith('ال')))return false;
      return a!=='ْ' && b!=='ْ';
    });
  }

  function index(entries) {
    const map=new Map();
    for(const entry of entries){
      const key=loose(entry.form);
      if(!key || !arabicText.test(entry.form) || !/\p{L}/u.test(key))continue;
      if(!map.has(key))map.set(key,[]);
      map.get(key).push(entry);
    }
    return map;
  }

  function readGlosses(entries=''){
    return entries.split('|').flatMap(entry=>{
      const separator=entry.indexOf('=');
      if(separator<1)return [];
      const form=entry.slice(0,separator).trim(), value=entry.slice(separator+1).trim();
      if(!value || /в зависимости от|по контексту|в зависимости .+ слов/i.test(value))return [];
      return [{form,value}];
    });
  }

  const editorial = entries => entries.map(([form,value,wordId])=>({form,value,word:byId.get(wordId)}));
  const common = index(readGlosses(glosses.common));
  const core = index(editorial(window.READER_BASIC_GLOSSES||[]));
  const shared = index(editorial(review.shared||[]));
  const local = new Map(Object.entries(glosses.lessons||{}).map(([id, entries])=>[id,index(readGlosses(entries))]));
  const hunaPhrases = B.courseId==='huna' ? new Map(Object.entries(window.HUNA_CONTEXTUAL_PHRASES||{})
    .map(([id, entries])=>[id,index(readGlosses(entries))])) : new Map();
  const edited = new Map(Object.entries(lessons).map(([id, entry])=>[id,index(editorial(entry.terms||[]))]));

  const dictionary=index(B.words.flatMap(word=>{
    if(word.excludeDrill || !word.ru)return [];
    const forms=[word.head, word.plural, ...(word.plurals||[]), ...Object.entries(word.forms||{})
      .filter(([kind])=>kind!=='preposition').map(([,value])=>value)];
    return forms.flatMap(value=>String(value||'').split(/\s*[|/–—-]\s*/))
      .map(form=>({form:form.trim(),value:word.ru,word}));
  }));

  const stop = new Set(['من','ان','أن','إن','علم','علي','العشاء']);
  function particles(surface){
    // Ambiguous short forms need the original vowels or a checked expression.
    const raw=marked(surface.replace(/^[وف](?:َ)?(?=[مإأ])/u,''));
    if(loose(raw)==='من'){
      if(raw.startsWith('مَ'))return 'кто';
      if(raw.startsWith('مِ'))return 'из, от';
    }
    if(loose(surface)==='هل')return 'ли (вопросительная частица)';
    if(loose(raw)==='العشاء'){
      if(raw.includes('عِ'))return 'ночная молитва';
      if(raw.includes('عَ'))return 'ужин';
    }
    if(loose(raw)==='إن'){
      if(raw.includes('ّ'))return 'поистине (усилительная частица)';
      if(raw.includes('ْ'))return 'если';
    }
    if(['ان','أن'].includes(loose(raw))){
      if(raw.includes('ّ'))return 'что (перед именной частью)';
      if(raw.includes('ْ'))return 'чтобы, что (перед глаголом)';
    }
    return null;
  }

  function variants(surface){
    const bases=[surface];
    // Try productive attached conjunctions and article forms only after the full span.
    if(loose(surface).length>3 && /^[وف](?:َ|(?=ال|بال|لل))/u.test(surface))bases.push(surface.replace(/^[وف]َ?/u,''));
    const matches=[...bases];
    for(const base of bases){
      if(/^[بكل][َُِ]?ال/u.test(base))matches.push(base.replace(/^[بكل][َُِ]?/u,''));
      if(/^ل[َُِ]?ل/u.test(base))matches.push(base.replace(/^ل[َُِ]?ل/u,'ال'));
    }
    for(const base of [...matches]){
      if(loose(base).length>4 && /^[اٱ]ل[ْ]?/u.test(base))matches.push(base.replace(/^[اٱ]ل[ْ]?/u,''));
    }
    return [...new Set(matches)];
  }

  function find(map, surface){
    const possible=(map?.get(loose(surface))||[]).filter(entry=>compatible(surface,entry.form));
    const exact=possible.filter(entry=>marked(entry.form)===marked(surface));
    return exact.length?exact:possible;
  }

  function one(entries){
    const unique=new Set(entries.map(entry=>ruKey(entry.value)));
    return unique.size===1?entries[0]:null;
  }

  function wordMatch(surface, id, value){
    const entries = find(dictionary,surface);
    const relevant = value ? entries.filter(entry=> {
      const meaning=ruKey(entry.value), gloss=ruKey(value);
      return meaning===gloss || (gloss.length>3&&(' '+meaning+' ').includes(' '+gloss+' '));
    }) : entries;
    const scoped = relevant.filter(entry=>entry.word.lesson===id);
    return one(scoped.length?scoped:relevant);
  }

  function validGloss(entry, surface, sentence, size){
    if(!entry?.value || /_{2,}/.test(entry.value))return false;
    if(size===1 && entry.value.trim().split(/\s+/).length>12)return false;
    return ruKey(entry.value)!==ruKey(sentence.ru) || loose(surface)===loose(sentence.text);
  }

  function explicit(id, surface, sentence){
    const checked=readings.get(sentence)?.get(loose(surface));
    if(checked)return {value:checked,source:'context',word:wordMatch(surface,id,checked)?.word};
    const pronoun=marked(surface).match(/^(وَ?)?أَ?نْ?ت([َِ])$/u);
    if(pronoun)return {value:(pronoun[1]?'а ты':'ты')+(pronoun[2]==='ِ'?' (к женщине)':' (к мужчине)'),source:'context'};
    const lessonEdit=one(find(edited.get(id),surface));
    const sharedEdit=one(find(shared,surface));
    const authored=lessonEdit||sharedEdit;
    return authored?{value:authored.value,source:'context',word:authored.word||wordMatch(surface,id,authored.value)?.word}:null;
  }

  function match(id, sentence, surface, size){
    if(size===1){
      const part=particles(surface);
      if(part)return {value:part,source:'context'};
      if(stop.has(loose(surface)))return null;
    }
    const forms = size===1 ? variants(surface) : [surface, ...(/^[وف]/u.test(surface)?[surface.replace(/^[وف]َ?/u,'')]:[])];
    for(const form of forms){
      if(size===1 && stop.has(loose(form)))continue;
      const lessonGloss=one(find(hunaPhrases.get(id),form))||one(find(local.get(id),form));
      const word=wordMatch(form,id);
      const commonGloss=one(find(common,form));
      const basic=one(find(core,form));
      const scoped=word?.word.lesson===id?word:null;
      const entry=[lessonGloss,scoped,commonGloss,basic,word].find(item=>validGloss(item,surface,sentence,size));
      if(entry)return {value:entry.value,source:entry===lessonGloss&&form===surface?'lesson':'dictionary',
        word:entry.word||wordMatch(form,id,entry.value)?.word};
    }
    return null;
  }

  function lineGloss(id,sentence,surface,start) {
    const form=loose(surface), key=sentenceKeys.get(sentence);
    if (!form) return null;
    const before=loose(sentence.text.slice(0,start)).split(' ').at(-1);
    const after=loose(sentence.text.slice(start+surface.length)).split(' ')[0];
    let value=additions.lines?.[key]?.[form];
    if(B.courseId==='huna1' && id==='7-1' && form==='بني'){
      if(before==='يا')value='сынок';
      else if(after==='الإسلام')value='был основан';
    }
    if(B.courseId==='huna'){
      if(id==='15-2' && form==='الحديث')value='разговор';
      if(id==='11-1' && form==='حفظت')value='ты выучила';
      if(id==='13-2' && form==='يعلم')value='он обучает';
      if(id==='16-2' && form==='يعلم')value='он знает';
    }
    if(B.courseId==='bayna'){
      if(form==='الحديث' && ['7-1','7-4'].includes(id))value='разговор, устная речь';
      if(form==='الحديث' && id==='8-1')value='хадис';
      if(form==='من'){
        if(['يشتري','يزيد','فقدها'].includes(after)) value=after==='فقدها'?'тот, кто':'кто';
        else if(['أكثر','خيرا','خير'].includes(before)) value='чем';
        else if(after==='الذين') value='среди';
      }
      if(form==='ومن'&&after==='ناحية')value='и с';
      if(form==='ما'&&before==='سنعطيك')value='то, что';
      if(form==='أن'&&['علينا','يجب','بعد','وبعد','يصح','بشرط','ولها'].includes(before))value='чтобы, перед глаголом';
    }
    return value?{value,source:'context',word:wordMatch(surface,id,value)?.word}:null;
  }
  function single(id,sentence,surface,start){
    const checked=lineGloss(id,sentence,surface,start);
    if(checked)return checked;
    const value=additions.words?.[id]?.[loose(surface)];
    if(value)return {value,source:'lesson',word:wordMatch(surface,id,value)?.word};
    return match(id,sentence,surface,1);
  }
  function units(id,sentence){
    if(cache.has(sentence))return cache.get(sentence);
    const occurrence = new Map((alignments[sentenceKeys.get(sentence)] || []).map(entry =>
      [entry[0] + ':' + entry[1], entry]));

    function contextualGloss(surface, start, gloss) {
      const entry = occurrence.get(start + ':' + surface);
      if (!entry && !gloss) return null;
      const value = window.readingGlossCase(entry ? entry[2] : gloss.value);
      if (!entry) return { ...gloss, value };
      return {
        value,
        source:entry[3] || B.courseId === 'bayna' ? 'context' : 'translation',
        word:wordMatch(surface, id, value)?.word || gloss?.word
      };
    }

    const individual = [...sentence.text.matchAll(/ﷺ|(?:(?!ﷺ)[\p{Script=Arabic}\p{M}])+/gu)]
      .filter(hit => /\p{L}/u.test(hit[0]))
      .map(hit => {
        const [surface] = hit, start = hit.index;
        const base = surface === 'ﷺ'
          ? { value:'да благословит его Аллах и приветствует', source:'context' }
          : explicit(id, surface, sentence) || single(id, sentence, surface, start);
        return { surface, start, end:start + surface.length, gloss:contextualGloss(surface, start, base) };
      });

    const result=[];
    for (let i=0; i<individual.length;) {
      const word = individual[i];
      let phrase;
      for (let size=Math.min(7,individual.length-i); size>1; size--) {
        const parts = individual.slice(i,i+size);
        const end = parts.at(-1).end;
        const surface = sentence.text.slice(word.start,end);
        if (!arabicText.test(surface) || /[،؛؟۔ﷺ]/u.test(surface)) continue;
        const key = loose(surface);
        const approved = readingPhrases.has(key) || readingPhrases.has(key.replace(/^[وف]/u,''));
        if (!approved && parts.every(part => part.gloss)) continue;
        const base = explicit(id,surface,sentence) || match(id,sentence,surface,size);
        const gloss = contextualGloss(surface,word.start,base);
        if (!gloss) continue;
        phrase = { start:word.start, end, surface, phrase:true, parts, gloss };
        break;
      }
      if (phrase) {
        result.push(phrase);
        i += phrase.parts.length;
      } else {
        if (word.gloss) result.push({ ...word, phrase:false });
        i++;
      }
    }
    cache.set(sentence,result);
    return result;
  }

  function translation(id,sentence,number){
    const revision=window.READER_SENTENCES?.[B.courseId]?.[id+':'+number];
    if(revision && revision.source===sentence.text && revision.previous===sentence.ru)return revision.ru;
    const entry=lessons[id]?.translations?.find(([n,original])=>n===number&&sentence.ru===original);
    return entry?entry[2]:sentence.ru;
  }

  return {units,translation};
};

