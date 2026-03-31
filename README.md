# DOCX to Markdown

An Obsidian plugin that converts Word (.docx) files to Markdown with extracted images. Works on both desktop and mobile.

## Features

- Convert any `.docx` file in your vault to Markdown
- Images are extracted and saved to a subfolder next to the output file
- Preserves headings, bold, italic, lists, tables, and links
- Uses [mammoth.js](https://github.com/mwilliamson/mammoth.js) for robust DOCX parsing
- Works on **mobile** (Android/iOS) — pure JavaScript, no external dependencies

## Usage

1. Add a `.docx` file to your vault
2. Right-click the file and select **Convert to Markdown**, or open it and use the command palette
3. A `.md` file is created next to the DOCX, with images in a subfolder:

```
Notes/
├── Report.docx            ← original
├── Report.md              ← converted
└── Report-images/
    ├── image_001.png
    └── image_002.jpg
```

## Settings

| Setting | Description | Default |
|---------|-------------|---------|
| Image subfolder | Name of the image subfolder | `images` |
| Preserve bold/italic | Keep formatting from the DOCX | On |

## Installation (BRAT)

1. Install the [BRAT](https://github.com/TfTHacker/obsidian42-brat) plugin
2. Add this repo: `martinjuskelis/obsidian-docx-to-md`
3. Enable the plugin in Settings → Community Plugins
