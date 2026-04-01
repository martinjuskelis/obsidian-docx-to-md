import mammoth from "mammoth";
import TurndownService from "turndown";
import { gfm } from "turndown-plugin-gfm";

export interface ConversionOptions {
	imageSubfolder: string;
	preserveStyles: boolean;
}

export interface ConversionResult {
	markdown: string;
	images: Map<string, ArrayBuffer>;
}

export async function convertDocx(
	data: ArrayBuffer,
	options: ConversionOptions,
	onProgress?: (msg: string) => void
): Promise<ConversionResult> {
	const report = onProgress ?? (() => {});

	// 1. Convert DOCX -> HTML via mammoth
	report("Converting DOCX to HTML...");

	const images = new Map<string, ArrayBuffer>();
	let imageCounter = 0;

	const mammothOptions: any = {
		convertImage: mammoth.images.imgElement((image: any) => {
			imageCounter++;
			const ext = mimeToExt(image.contentType || "image/png");
			const filename = `image_${String(imageCounter).padStart(3, "0")}.${ext}`;

			return image.read("base64").then((base64: string) => {
				images.set(filename, base64ToArrayBuffer(base64));
				return { src: `${options.imageSubfolder}/${filename}` };
			});
		}),
	};

	// When preserveStyles is off, map everything to plain paragraphs
	if (!options.preserveStyles) {
		mammothOptions.styleMap = [
			"b => ",
			"i => ",
			"u => ",
			"strike => ",
		];
	}

	const result = await mammoth.convertToHtml(
		{ arrayBuffer: data },
		mammothOptions
	);

	if (result.messages.length > 0) {
		const warnings = result.messages
			.filter((m: any) => m.type === "warning")
			.map((m: any) => m.message);
		if (warnings.length > 0) {
			console.warn("docx-to-md: conversion warnings:", warnings);
		}
	}

	// 2. Convert HTML -> Markdown via turndown
	report("Converting HTML to Markdown...");

	const turndown = new TurndownService({
		headingStyle: "atx",
		codeBlockStyle: "fenced",
		bulletListMarker: "-",
		emDelimiter: "*",
	});
	turndown.use(gfm);
	turndown.remove(["style", "script"]);

	const markdown = turndown.turndown(result.value);

	report("Done.");
	return { markdown, images };
}

function mimeToExt(mime: string): string {
	const map: Record<string, string> = {
		"image/png": "png",
		"image/jpeg": "jpg",
		"image/gif": "gif",
		"image/svg+xml": "svg",
		"image/webp": "webp",
		"image/bmp": "bmp",
		"image/tiff": "tiff",
		"image/emf": "emf",
		"image/wmf": "wmf",
		"image/x-emf": "emf",
		"image/x-wmf": "wmf",
	};
	return map[mime] || "png";
}

function base64ToArrayBuffer(base64: string): ArrayBuffer {
	const raw = atob(base64);
	const bytes = new Uint8Array(raw.length);
	for (let i = 0; i < raw.length; i++) {
		bytes[i] = raw.charCodeAt(i);
	}
	return bytes.buffer;
}
