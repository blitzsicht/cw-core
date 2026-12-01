// Fixture für tests/mail-profile/mail-profile.test.js. Werte erfunden.
const BRAND = 'Fixture Bäckerei & Café';

export const siteData = {
  name: BRAND,
  tagline: 'Brot mit Plan.',
  url: 'https://fixture-baeckerei.example',

  persons: [
    {
      slug: 'anna-fixture',
      name: 'Anna Fixture',
      position: 'Geschäftsführerin',
      email: 'info@fixture-baeckerei.example',
      mailAddress: 'a.fixture@fixture-baeckerei.example',
      mailLogin: 'anna.fixture@fixture-baeckerei.example',
      mailProvider: 'strato',
    },
    {
      slug: 'ben-fixture',
      name: 'Ben Fixture',
      email: 'info@fixture-baeckerei.example',
    },
  ],

  legal: {
    form: 'GmbH',
    owner: 'Fixture Bäckerei GmbH',
    email: 'info@fixture-baeckerei.example',
  },
} as const;
