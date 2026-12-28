export const origin = 'http://127.0.0.1:4173';
export const key = 'stepora.local.v1';
export const fields = ['District', 'Programme', 'Year'] as const;
export type Step = 'Apply' | typeof fields[number] | 'Preview';

// A guide describes the order of controls. It has no selectors, URLs or user values.
export function encode(steps: Step[]) {
  return {origin, version: 1, steps: [...steps]};
}

export function decode(value: unknown): Step[] | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const data = value as Record<string, unknown>;
  if (Object.keys(data).length !== 3 || data.origin !== origin || data.version !== 1) return null;
  const steps = data.steps;
  if (!Array.isArray(steps) || steps.length < 3 || steps.length > 5) return null;
  if (steps[0] !== 'Apply' || steps.at(-1) !== 'Preview') return null;
  const body = steps.slice(1, -1);
  if (!body.includes('District') || new Set(body).size !== body.length) return null;
  if (!body.every(step => fields.includes(step))) return null;
  return [...steps];
}

export function identify(el: HTMLElement): Step | 'alternative' | undefined {
  if (el instanceof HTMLSelectElement) return fields.find(name=>name.toLowerCase() === el.id);
  if (!(el instanceof HTMLButtonElement)) return;
  switch (el.textContent?.trim()) {
    case 'Apply': return 'Apply';
    case 'Preview': return 'Preview';
    case 'Review application': return 'alternative';
  }
}

export type Language = 'en' | 'hi' | 'bn';
const instructions = {
  en: {
    Apply: 'Click Apply to open the form.',
    District: 'Choose a district from the list.',
    Programme: 'Choose your programme.',
    Year: 'Choose your year of study.',
    Preview: 'Click Preview to check the application.',
    alternative: 'Click “Review application” to check your details.'
  },
  hi: {
    Apply: 'फॉर्म खोलने के लिए Apply दबाएँ।',
    District: 'District में अपना ज़िला चुनें।',
    Programme: 'Programme में अपना कोर्स चुनें।',
    Year: 'Year में अपनी पढ़ाई का वर्ष चुनें।',
    Preview: 'आवेदन जाँचने के लिए Preview दबाएँ।',
    alternative: 'जानकारी जाँचने के लिए Review application दबाएँ।'
  },
  bn: {
    Apply: 'ফর্ম খুলতে Apply চাপুন।',
    District: 'District থেকে আপনার জেলা বেছে নিন।',
    Programme: 'Programme থেকে আপনার কোর্স বেছে নিন।',
    Year: 'Year থেকে আপনার শিক্ষাবর্ষ বেছে নিন।',
    Preview: 'আবেদন যাচাই করতে Preview চাপুন।',
    alternative: 'তথ্য যাচাই করতে Review application চাপুন।'
  }
};
export function promptFor(lang: Language, step: Step | 'alternative') {
  return instructions[lang][step];
}

export const recovery = {
  en: {
    renamed: 'Preview may now be called “Review application”. Is that correct?',
    duplicate: 'Two controls match. Restore Original layout to continue.',
    missing: 'Target missing. Restore Original layout or reload the demo.',
    confirm: 'Confirm new label',
    paused: 'Guide paused',
    retry: 'Try the highlighted control to continue.'
  },
  hi: {
    renamed: 'क्या Preview का नया नाम “Review application” है? जाँचकर पुष्टि करें।',
    duplicate: 'दो विकल्प मेल खाते हैं। आगे बढ़ने के लिए Original लेआउट चुनें।',
    missing: 'विकल्प नहीं मिला। Original लेआउट चुनें या डेमो फिर से खोलें।',
    confirm: 'नए नाम की पुष्टि करें',
    paused: 'गाइड रुकी है',
    retry: 'आगे बढ़ने के लिए हाइलाइट किया गया विकल्प चुनें।'
  },
  bn: {
    renamed: 'Preview-এর নতুন নাম কি “Review application”? দেখে নিশ্চিত করুন।',
    duplicate: 'দুটি বিকল্প মিলে গেছে। এগোতে Original লেআউট বেছে নিন।',
    missing: 'বিকল্পটি পাওয়া যায়নি। Original লেআউট বেছে নিন অথবা ডেমো আবার খুলুন।',
    confirm: 'নতুন নাম নিশ্চিত করুন',
    paused: 'গাইড থেমে আছে',
    retry: 'এগোতে হাইলাইট করা বিকল্পটি বেছে নিন।'
  }
} as const;
