export const tools = [
  { name: 'Resize', iconPath: 'M4 9V4h5 M15 4h5v5 M20 15v5h-5 M9 20H4v-5 M4 4l5 5 M20 20l-5-5', path: '/resize-image', description: 'Set the width and height in pixels.' },
  { name: 'Crop', iconPath: 'M6 3v15h15 M3 6h15v15', path: '/crop-image', description: 'Keep the part of the image you want.' },
  { name: 'Compress', iconPath: 'M4 4l6 6 M4 10h6V4 M20 20l-6-6 M14 20v-6h6', path: '/compress-image', description: 'Reduce the file size for sharing.' },
  { name: 'Rotate', iconPath: 'M3 11a9 9 0 1 1 2.6 6.4 M3 4v7h7', path: '/rotate-image', description: 'Turn a sideways image upright.' },
  { name: 'Convert', iconPath: 'M4 7h15 M15 3l4 4-4 4 M20 17H5 M9 13l-4 4 4 4', path: '/convert-image', description: 'Change between JPEG and PNG.' },
  { name: 'Photo Sheet', iconPath: 'M4 3h16v18H4z M7 7h4v5H7z M13 7h4v5h-4z M7 14h4v4H7z M13 14h4v4h-4z', path: '/photo-sheet', description: 'Arrange photo copies on a sheet.' },
  { name: 'Signature', iconPath: 'M3 17c4-1 7-12 10-12 4 0-5 12-2 12 2 0 4-6 6-6 2 0-1 5 2 5h2 M3 21h18', path: '/signature-maker', description: 'Draw or clean your own signature image.' },
  { name: 'Application Photo', iconPath: 'M5 3h14v18H5z M12 7a3 3 0 1 0 0 6a3 3 0 1 0 0-6 M7 19c0-5 10-5 10 0', path: '/application-photo', description: 'Crop and size a photo for your application.' },
  { name: 'Image to PDF', iconPath: 'M5 3h10l4 4v14H5z M15 3v5h4 M8 17l3-4 2 2 2-3 2 5z', path: '/image-to-pdf', description: 'Arrange images into a downloadable PDF.' },
] as const