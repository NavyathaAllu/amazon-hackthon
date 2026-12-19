import type { AppLocale } from '../types'

const english = {
  plan: 'Plan trip',
  routes: 'Routes',
  analysis: 'Analysis',
  navigation: 'Navigation',
  history: 'Journey history',
  settings: 'Settings',
  signIn: 'Sign in',
  signUp: 'Create account',
  guest: 'Continue as guest',
  demo: 'Demo data',
  theme: 'Theme',
}

const hindi = {
  plan: 'यात्रा की योजना',
  routes: 'मार्ग',
  analysis: 'विश्लेषण',
  navigation: 'नेविगेशन',
  history: 'यात्रा इतिहास',
  settings: 'सेटिंग्स',
  signIn: 'साइन इन',
  signUp: 'खाता बनाएं',
  guest: 'अतिथि के रूप में जारी रखें',
  demo: 'डेमो डेटा',
  theme: 'थीम',
}

const telugu = {
  plan: 'ప్రయాణాన్ని ప్లాన్ చేయండి',
  routes: 'మార్గాలు',
  analysis: 'విశ్లేషణ',
  navigation: 'నావిగేషన్',
  history: 'ప్రయాణ చరిత్ర',
  settings: 'సెట్టింగ్‌లు',
  signIn: 'సైన్ ఇన్',
  signUp: 'ఖాతా సృష్టించండి',
  guest: 'అతిథిగా కొనసాగండి',
  demo: 'డెమో డేటా',
  theme: 'థీమ్',
}

export const translations = {
  en: english,
  hi: hindi,
  te: telugu,
} satisfies Record<AppLocale, typeof english>

export type TranslationKey = keyof typeof english
