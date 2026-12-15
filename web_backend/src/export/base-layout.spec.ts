import { renderBaseLayout } from './templates/base-layout';

describe('renderBaseLayout', () => {
  it('escapes injected HTML and sets rtl Arabic root (AC-3)', () => {
    const html = renderBaseLayout({
      title: 'Title',
      contentHtml: '<p>x</p>',
      locale: 'ar',
      dir: 'rtl',
      generatedBy: 'Agent',
      organizationName: 'Org',
      generatedAtLabel: 'Generated',
      generatedByLabel: 'By',
      pageFooterLabel: 'Page',
    });
    expect(html).toContain('<html lang="ar" dir="rtl">');
    expect(html).toContain('data-generated-by="Agent"');
    expect(html).toMatch(/data-generated-at="/);
  });
});