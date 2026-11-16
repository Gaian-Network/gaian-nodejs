import { beforeEach, describe, expect, it } from 'vitest';
import * as kycEnums from '../kyc_enums';
import type { SubmitKycRequest } from '../kyc_submit';
import { getCall, makeClient, mockFetch, mockOk } from './helpers';

beforeEach(() => {
  mockFetch.mockReset();
});

const base = {
  userId: 'usr_1',
  firstName: 'Nguyen',
  lastName: 'Van A',
  email: 'a@example.com',
  dateOfBirth: '1990-01-15',
  nationality: 'VN',
  nationalId: '012345678901',
  type: 'ID_CARD',
  expiryDate: '2030-01-01',
  addressLine1: '123 Le Loi',
  city: 'HCMC',
  countryOfResidence: 'VN',
  occupation: 'OCC9',
} as const;

describe('submitKyc omits empty optional fields', () => {
  it('sends no phone or gender keys when they are absent', async () => {
    mockOk({ requestId: 'r1', data: { userId: 'usr_1', email: 'a@example.com', kycStatus: 'PROCESSING' } });

    await makeClient().submitKyc(base);

    const body = JSON.parse(getCall()[1].body as string) as Record<string, unknown>;
    expect(body).not.toHaveProperty('phoneCountryCode');
    expect(body).not.toHaveProperty('phoneNumber');
    expect(body).not.toHaveProperty('gender');
  });

  it('drops empty-string optional fields but keeps an empty required field', async () => {
    mockOk({ requestId: 'r1', data: { userId: 'usr_1', email: 'a@example.com', kycStatus: 'PROCESSING' } });

    await makeClient().submitKyc({
      ...base,
      firstName: '',
      gender: '',
      phoneCountryCode: '',
      phoneNumber: '',
      addressLine2: '',
      state: '',
      zipCode: '',
      issueDate: '',
    } as unknown as SubmitKycRequest);

    const body = JSON.parse(getCall()[1].body as string) as Record<string, unknown>;
    for (const key of ['gender', 'phoneCountryCode', 'phoneNumber', 'addressLine2', 'state', 'zipCode', 'issueDate']) {
      expect(body).not.toHaveProperty(key);
    }
    expect(body['firstName']).toBe('');
  });

  it.each(['DRIVERS_LICENSE', 'RESIDENCE_PERMIT'] as const)('accepts document type %s and sends phone, gender and kycReport', async (type) => {
    mockOk({ requestId: 'r1', data: { userId: 'usr_1', email: 'a@example.com', kycStatus: 'PROCESSING' } });

    await makeClient().submitKyc({
      ...base,
      type,
      gender: 'female',
      phoneCountryCode: '+84',
      phoneNumber: '912345678',
      kycReport: 'report-ref',
    });

    expect(JSON.parse(getCall()[1].body as string)).toMatchObject({
      type,
      gender: 'female',
      phoneCountryCode: '+84',
      phoneNumber: '912345678',
      kycReport: 'report-ref',
    });
  });

  it('exports constants for the new document types', () => {
    expect((kycEnums as Record<string, unknown>)['DocumentTypeDriversLicense']).toBe('DRIVERS_LICENSE');
    expect((kycEnums as Record<string, unknown>)['DocumentTypeResidencePermit']).toBe('RESIDENCE_PERMIT');
  });
});
