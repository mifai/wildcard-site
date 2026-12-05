/*
 * The one file an operator edits.
 *
 * company       - the company name shown on every page (replaceable).
 * downloadUrl   - public address of the preview installer. null = not published:
 *                 the Downloads page says so and offers no installer.
 * contactEmail  - public contact address. null = not set: the Contact page says so,
 *                 and a feedback note can only be kept as a local draft.
 */
window.CLAUDE_COMPANY_CONFIG = {
  company: "Wildcard",
  downloadUrl: null,
  contactEmail: null
};
