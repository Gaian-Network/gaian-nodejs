/** Constrains SubmitKycRequest.gender. */
export type Gender = 'male' | 'female';

export const GenderMale: Gender = 'male';
export const GenderFemale: Gender = 'female';

/** Constrains SubmitKycRequest.type — the kind of identity document being submitted. */
export type DocumentType = 'ID_CARD' | 'PASSPORT' | 'DRIVERS_LICENSE' | 'RESIDENCE_PERMIT';

export const DocumentTypeIDCard: DocumentType = 'ID_CARD';
export const DocumentTypePassport: DocumentType = 'PASSPORT';
export const DocumentTypeDriversLicense: DocumentType = 'DRIVERS_LICENSE';
export const DocumentTypeResidencePermit: DocumentType = 'RESIDENCE_PERMIT';

/** Constrains SubmitKycRequest.occupation. */
export type OccupationCode =
  | 'OCC1'
  | 'OCC2'
  | 'OCC3'
  | 'OCC4'
  | 'OCC5'
  | 'OCC6'
  | 'OCC7'
  | 'OCC8'
  | 'OCC9'
  | 'OCC10'
  | 'OCC11'
  | 'OCC12';

export const OccupationCSuiteExecutive: OccupationCode = 'OCC1';
export const OccupationEmployee: OccupationCode = 'OCC2';
export const OccupationEntrepreneur: OccupationCode = 'OCC3';
export const OccupationForeignWorker: OccupationCode = 'OCC4';
export const OccupationForeignDomesticWorker: OccupationCode = 'OCC5';
export const OccupationHomeMaker: OccupationCode = 'OCC6';
export const OccupationMiddleManagement: OccupationCode = 'OCC7';
export const OccupationPilot: OccupationCode = 'OCC8';
export const OccupationProfessional: OccupationCode = 'OCC9';
export const OccupationSeniorManagement: OccupationCode = 'OCC10';
export const OccupationStudent: OccupationCode = 'OCC11';
export const OccupationOthers: OccupationCode = 'OCC12';

/** Constrains SubmitKycRequest.nationality to an ISO 3166-1 alpha-2 country code (e.g. "VN", "US"). */
export type NationalityCode = string;

/** All officially assigned ISO 3166-1 alpha-2 country codes. See: https://www.iso.org/iso-3166-country-codes.html */
export const ISO_3166_ALPHA_2_CODES: ReadonlySet<string> = new Set([
  'AD', 'AE', 'AF', 'AG', 'AI', 'AL', 'AM', 'AO', 'AQ', 'AR',
  'AS', 'AT', 'AU', 'AW', 'AX', 'AZ', 'BA', 'BB', 'BD', 'BE',
  'BF', 'BG', 'BH', 'BI', 'BJ', 'BL', 'BM', 'BN', 'BO', 'BQ',
  'BR', 'BS', 'BT', 'BV', 'BW', 'BY', 'BZ', 'CA', 'CC', 'CD',
  'CF', 'CG', 'CH', 'CI', 'CK', 'CL', 'CM', 'CN', 'CO', 'CR',
  'CU', 'CV', 'CW', 'CX', 'CY', 'CZ', 'DE', 'DJ', 'DK', 'DM',
  'DO', 'DZ', 'EC', 'EE', 'EG', 'EH', 'ER', 'ES', 'ET', 'FI',
  'FJ', 'FK', 'FM', 'FO', 'FR', 'GA', 'GB', 'GD', 'GE', 'GF',
  'GG', 'GH', 'GI', 'GL', 'GM', 'GN', 'GP', 'GQ', 'GR', 'GS',
  'GT', 'GU', 'GW', 'GY', 'HK', 'HM', 'HN', 'HR', 'HT', 'HU',
  'ID', 'IE', 'IL', 'IM', 'IN', 'IO', 'IQ', 'IR', 'IS', 'IT',
  'JE', 'JM', 'JO', 'JP', 'KE', 'KG', 'KH', 'KI', 'KM', 'KN',
  'KP', 'KR', 'KW', 'KY', 'KZ', 'LA', 'LB', 'LC', 'LI', 'LK',
  'LR', 'LS', 'LT', 'LU', 'LV', 'LY', 'MA', 'MC', 'MD', 'ME',
  'MF', 'MG', 'MH', 'MK', 'ML', 'MM', 'MN', 'MO', 'MP', 'MQ',
  'MR', 'MS', 'MT', 'MU', 'MV', 'MW', 'MX', 'MY', 'MZ', 'NA',
  'NC', 'NE', 'NF', 'NG', 'NI', 'NL', 'NO', 'NP', 'NR', 'NU',
  'NZ', 'OM', 'PA', 'PE', 'PF', 'PG', 'PH', 'PK', 'PL', 'PM',
  'PN', 'PR', 'PS', 'PT', 'PW', 'PY', 'QA', 'RE', 'RO', 'RS',
  'RU', 'RW', 'SA', 'SB', 'SC', 'SD', 'SE', 'SG', 'SH', 'SI',
  'SJ', 'SK', 'SL', 'SM', 'SN', 'SO', 'SR', 'SS', 'ST', 'SV',
  'SX', 'SY', 'SZ', 'TC', 'TD', 'TF', 'TG', 'TH', 'TJ', 'TK',
  'TL', 'TM', 'TN', 'TO', 'TR', 'TT', 'TV', 'TW', 'TZ', 'UA',
  'UG', 'UM', 'US', 'UY', 'UZ', 'VA', 'VC', 'VE', 'VG', 'VI',
  'VN', 'VU', 'WF', 'WS', 'XK', 'YE', 'YT', 'ZA', 'ZM', 'ZW',
]);

/** Reports whether code is a recognized ISO 3166-1 alpha-2 country code. */
export function isValidNationalityCode(code: string): boolean {
  return ISO_3166_ALPHA_2_CODES.has(code);
}
