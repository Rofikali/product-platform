import type { tools } from './tools'

// Render a short, original example in the HTML of each tool, even before a file is selected.
export const fieldGuides = {
  '/resize-image': {
    title: 'Resize without stretching a photo',
    example: 'For a 1600 × 1200 photo, choose 50% to get 800 × 600. Keep Maintain aspect ratio checked while you drag a purple handle. Type a width if a form specifies an exact number of pixels.',
    check: 'If the required shape is different, crop to that shape first. Enlarging adds pixels but cannot restore missing detail. Check the downloaded PNG at actual size.'
  },
  '/crop-image': {
    title: 'Crop an exact square or rectangle',
    example: 'Choose Square for a profile picture. Drag a corner to change its size, then drag the box to position it. For a precise 300 × 300 crop, enter 300 for Width in Square mode and keep the selection inside the image.',
    check: 'Left and Top count from the upper left in pixels. To take the middle 600 × 400 from a landscape 1000 × 600 photo, use Free mode, Left 200 and Top 100.'
  },
  '/compress-image': {
    title: 'Meet a JPEG file-size limit',
    example: 'If a form allows 50 KB, choose Target file size and enter 50. For a visual comparison, return to JPEG quality and start at 80. Lower the slider a little at a time and inspect small text or hair detail.',
    check: 'If the JPEG cannot fit, resize the original first. Keep the original PNG if transparency matters. JPEG replaces transparent areas with white.'
  },
  '/convert-image': {
    title: 'Choose between PNG and JPEG',
    example: 'For a transparent logo, use PNG. For a photograph that needs a white background behind transparent areas, choose JPEG. Changing the file extension alone does not convert an image.',
    check: 'Inspect fine lines and edges at full size. Converting a compressed JPEG to PNG preserves the decoded picture but cannot recover detail already lost.'
  },
  '/rotate-image': {
    title: 'Straighten a sideways camera photo',
    example: 'If the top of a document points left, choose 90° clockwise. If it points right, choose 270°. Choose 180° for an upside-down scan.',
    check: 'A quarter turn swaps width and height. A 1200 × 800 image becomes 800 × 1200. Check the saved PNG in another viewer before submitting it.'
  },
  '/application-photo': {
    title: 'Frame a photo for an online form',
    example: 'Copy the width, height and maximum KB from the current form. For a 200 × 300 example, center the subject in the rectangle, then zoom and drag the guide until the required margins are visible.',
    check: 'Review the exported JPEG. Pixel dimensions and file size alone cannot confirm a form’s background, face size or other acceptance rules.'
  },
  '/signature-maker': {
    title: 'Keep fine signature strokes readable',
    example: 'Draw your own signature or import a scan. Adjust background removal in small steps and inspect the thinnest lines. Lower the cutoff to remove more light areas. Raise it if faint strokes disappear.',
    check: 'Use a transparent PNG when placing a signature over a document. Use a white background when the receiving form requires one. Save the file before ending the session.'
  },
  '/photo-sheet': {
    title: 'Check photo sizes before printing a full sheet',
    example: 'Set the paper size to the paper in your printer. Choose the required photo size and copy count. Select Start at top left for a fresh sheet, or drag the block to unused paper. For one copy choose its number, then set Left and Top from the paper edges. Leave room for the printer’s non-printing edges.',
    check: 'Print one test sheet at actual size. Turn off fit-to-page scaling. Measure a single photo with a ruler before printing the batch and adjust the print settings if necessary.'
  },
  '/image-to-pdf': {
    title: 'Prepare a readable multi-page PDF',
    example: 'Check each scan for rotation and cut-off edges. Add the pages, place them in reading order and inspect the first and last page before downloading the PDF.',
    check: 'Open the downloaded PDF and check small text at normal zoom. An image-only page does not become searchable text simply by saving it in a PDF.'
  }
} satisfies Record<typeof tools[number]['path'], { title: string, example: string, check: string }>
