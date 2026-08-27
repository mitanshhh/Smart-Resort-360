export interface CountryInfo {
  code: string;
  name: string;
  dialCode: string;
  flag: string;
  nationality: string;
}

export const COUNTRIES: CountryInfo[] = [
  { code: 'IN', name: 'India', dialCode: '+91', flag: '🇮🇳', nationality: 'Indian' },
  { code: 'US', name: 'United States', dialCode: '+1', flag: '🇺🇸', nationality: 'American' },
  { code: 'GB', name: 'United Kingdom', dialCode: '+44', flag: '🇬🇧', nationality: 'British' },
  { code: 'AE', name: 'United Arab Emirates', dialCode: '+971', flag: '🇦🇪', nationality: 'Emirati' },
  { code: 'CA', name: 'Canada', dialCode: '+1', flag: '🇨🇦', nationality: 'Canadian' },
  { code: 'AU', name: 'Australia', dialCode: '+61', flag: '🇦🇺', nationality: 'Australian' },
  { code: 'DE', name: 'Germany', dialCode: '+49', flag: '🇩🇪', nationality: 'German' },
  { code: 'FR', name: 'France', dialCode: '+33', flag: '🇫🇷', nationality: 'French' },
  { code: 'SG', name: 'Singapore', dialCode: '+65', flag: '🇸🇬', nationality: 'Singaporean' },
  { code: 'JP', name: 'Japan', dialCode: '+81', flag: '🇯🇵', nationality: 'Japanese' },
  { code: 'SA', name: 'Saudi Arabia', dialCode: '+966', flag: '🇸🇦', nationality: 'Saudi' },
  { code: 'QA', name: 'Qatar', dialCode: '+974', flag: '🇶🇦', nationality: 'Qatari' },
  { code: 'IT', name: 'Italy', dialCode: '+39', flag: '🇮🇹', nationality: 'Italian' },
  { code: 'ES', name: 'Spain', dialCode: '+34', flag: '🇪🇸', nationality: 'Spanish' },
  { code: 'CH', name: 'Switzerland', dialCode: '+41', flag: '🇨🇭', nationality: 'Swiss' },
  { code: 'NL', name: 'Netherlands', dialCode: '+31', flag: '🇳🇱', nationality: 'Dutch' },
  { code: 'SE', name: 'Sweden', dialCode: '+46', flag: '🇸🇪', nationality: 'Swedish' },
  { code: 'NO', name: 'Norway', dialCode: '+47', flag: '🇳🇴', nationality: 'Norwegian' },
  { code: 'DK', name: 'Denmark', dialCode: '+45', flag: '🇩🇰', nationality: 'Danish' },
  { code: 'NZ', name: 'New Zealand', dialCode: '+64', flag: '🇳🇿', nationality: 'New Zealander' },
  { code: 'BR', name: 'Brazil', dialCode: '+55', flag: '🇧🇷', nationality: 'Brazilian' },
  { code: 'MX', name: 'Mexico', dialCode: '+52', flag: '🇲🇽', nationality: 'Mexican' },
  { code: 'ZA', name: 'South Africa', dialCode: '+27', flag: '🇿🇦', nationality: 'South African' },
  { code: 'MY', name: 'Malaysia', dialCode: '+60', flag: '🇲🇾', nationality: 'Malaysian' },
  { code: 'TH', name: 'Thailand', dialCode: '+66', flag: '🇹🇭', nationality: 'Thai' },
  { code: 'ID', name: 'Indonesia', dialCode: '+62', flag: '🇮🇩', nationality: 'Indonesian' },
  { code: 'KR', name: 'South Korea', dialCode: '+82', flag: '🇰🇷', nationality: 'South Korean' },
  { code: 'CN', name: 'China', dialCode: '+86', flag: '🇨🇳', nationality: 'Chinese' },
  { code: 'HK', name: 'Hong Kong', dialCode: '+852', flag: '🇭🇰', nationality: 'Hong Konger' },
  { code: 'TR', name: 'Turkey', dialCode: '+90', flag: '🇹🇷', nationality: 'Turkish' },
  { code: 'EG', name: 'Egypt', dialCode: '+20', flag: '🇪🇬', nationality: 'Egyptian' },
  { code: 'RU', name: 'Russia', dialCode: '+7', flag: '🇷🇺', nationality: 'Russian' },
  { code: 'IE', name: 'Ireland', dialCode: '+353', flag: '🇮🇪', nationality: 'Irish' },
  { code: 'BE', name: 'Belgium', dialCode: '+32', flag: '🇧🇪', nationality: 'Belgian' },
  { code: 'AT', name: 'Austria', dialCode: '+43', flag: '🇦🇹', nationality: 'Austrian' },
  { code: 'PT', name: 'Portugal', dialCode: '+351', flag: '🇵🇹', nationality: 'Portuguese' },
  { code: 'GR', name: 'Greece', dialCode: '+30', flag: '🇬🇷', nationality: 'Greek' },
  { code: 'PL', name: 'Poland', dialCode: '+48', flag: '🇵🇱', nationality: 'Polish' },
  { code: 'CZ', name: 'Czech Republic', dialCode: '+420', flag: '🇨🇿', nationality: 'Czech' },
  { code: 'IL', name: 'Israel', dialCode: '+972', flag: '🇮🇱', nationality: 'Israeli' },
  { code: 'PH', name: 'Philippines', dialCode: '+63', flag: '🇵🇭', nationality: 'Filipino' },
  { code: 'VN', name: 'Vietnam', dialCode: '+84', flag: '🇻🇳', nationality: 'Vietnamese' },
  { code: 'PK', name: 'Pakistan', dialCode: '+92', flag: '🇵🇰', nationality: 'Pakistani' },
  { code: 'BD', name: 'Bangladesh', dialCode: '+880', flag: '🇧🇩', nationality: 'Bangladeshi' },
  { code: 'LK', name: 'Sri Lanka', dialCode: '+94', flag: '🇱🇰', nationality: 'Sri Lankan' },
  { code: 'NP', name: 'Nepal', dialCode: '+977', flag: '🇳🇵', nationality: 'Nepalese' },
  { code: 'KW', name: 'Kuwait', dialCode: '+965', flag: '🇰🇼', nationality: 'Kuwaiti' },
  { code: 'OM', name: 'Oman', dialCode: '+968', flag: '🇴🇲', nationality: 'Omani' },
  { code: 'BH', name: 'Bahrain', dialCode: '+973', flag: '🇧🇭', nationality: 'Bahraini' },
  { code: 'AR', name: 'Argentina', dialCode: '+54', flag: '🇦🇷', nationality: 'Argentine' },
  { code: 'CL', name: 'Chile', dialCode: '+56', flag: '🇨🇱', nationality: 'Chilean' },
  { code: 'CO', name: 'Colombia', dialCode: '+57', flag: '🇨🇴', nationality: 'Colombian' },
  { code: 'NG', name: 'Nigeria', dialCode: '+234', flag: '🇳🇬', nationality: 'Nigerian' },
  { code: 'KE', name: 'Kenya', dialCode: '+254', flag: '🇰🇪', nationality: 'Kenyan' },
];

export function normalizePhoneNumber(raw: string, defaultCountryCode = '+91'): string {
  if (!raw) return '';
  let cleaned = raw.trim().replace(/[\s\-\(\)]/g, '');
  if (cleaned.startsWith('+')) {
    return cleaned;
  }
  if (cleaned.startsWith('00')) {
    return `+${cleaned.slice(2)}`;
  }
  if (cleaned.startsWith('0')) {
    cleaned = cleaned.replace(/^0+/, '');
  }
  if (cleaned.length === 10 && !cleaned.startsWith('1')) {
    return `${defaultCountryCode}${cleaned}`;
  }
  return `+${cleaned}`;
}
