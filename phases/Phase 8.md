# PHASE 8 — Resume Design, Preview and PDF Export

Act as a Senior Frontend Engineer and Document Generation Engineer.

Implement resume formatting and export.

## Features

- Professional resume templates.
- Template selection.
- Live preview.
- Editable resume content.
- Section ordering.
- Typography controls.
- Spacing and layout settings.
- Page-break management.
- PDF export.
- Version history.
- Download generated resume.

## Templates

Initially create:
1. Professional.
2. Modern.
3. Minimal.
4. Technical.
5. Fresher / Entry Level.

Templates must be ATS-conscious:
- Clear section headings.
- Readable typography.
- Consistent formatting.
- Avoid unnecessary decorative elements.
- Avoid complex layouts that make parsing harder.

Do not promise ATS compatibility guarantees.

## Backend

Implement secure PDF generation using Puppeteer or another appropriate rendering solution.

Ensure users can only export their own resumes.

Store PDF files privately.

Use short-lived signed download URLs where appropriate.

## Testing

Test:
- Different resume lengths.
- Multiple pages.
- Long experience descriptions.
- Special characters.
- Empty optional sections.
- PDF generation failures.
- Unauthorized downloads.