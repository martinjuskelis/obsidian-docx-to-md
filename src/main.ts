import { Notice, Plugin, TFile, TFolder } from "obsidian";
import {
	DEFAULT_SETTINGS,
	DocxToMdSettingTab,
	type DocxToMdSettings,
} from "./settings";
import { convertDocx, type ConversionResult } from "./converter";

export default class DocxToMdPlugin extends Plugin {
	settings: DocxToMdSettings = DEFAULT_SETTINGS;

	async onload() {
		await this.loadSettings();

		this.addCommand({
			id: "convert-docx-to-md",
			name: "Convert DOCX to Markdown",
			checkCallback: (checking: boolean) => {
				const file = this.app.workspace.getActiveFile();
				if (!file || file.extension !== "docx") return false;
				if (!checking) this.convertDocx(file);
				return true;
			},
		});

		this.registerEvent(
			this.app.workspace.on("file-menu", (menu, abstractFile) => {
				if (!(abstractFile instanceof TFile)) return;
				if (abstractFile.extension !== "docx") return;
				menu.addItem((item) => {
					item.setTitle("Convert to Markdown")
						.setIcon("file-text")
						.onClick(() => this.convertDocx(abstractFile));
				});
			})
		);

		this.addSettingTab(new DocxToMdSettingTab(this.app, this));
	}

	async loadSettings() {
		this.settings = Object.assign(
			{},
			DEFAULT_SETTINGS,
			await this.loadData()
		);
	}

	async saveSettings() {
		await this.saveData(this.settings);
	}

	private converting = false;

	private async convertDocx(file: TFile) {
		if (this.converting) {
			new Notice("A conversion is already in progress.");
			return;
		}
		this.converting = true;

		const progressNotice = new Notice("Starting DOCX conversion...", 0);

		try {
			progressNotice.setMessage("Reading DOCX file...");
			const data = await this.app.vault.readBinary(file);

			const result = await convertDocx(
				data,
				{
					imageSubfolder: this.settings.imageSubfolder,
					preserveStyles: this.settings.preserveStyles,
				},
				(msg) => progressNotice.setMessage(msg)
			);

			progressNotice.setMessage("Saving files...");
			await this.saveResult(file, result);

			progressNotice.hide();
			const imgCount = result.images.size;
			const imgMsg = imgCount > 0 ? ` with ${imgCount} image${imgCount > 1 ? "s" : ""}` : "";
			new Notice(
				`Converted ${file.basename} to Markdown${imgMsg}.`,
				5000
			);
		} catch (err) {
			progressNotice.hide();
			const msg = err instanceof Error ? err.message : String(err);
			new Notice(`DOCX conversion failed: ${msg}`, 8000);
			console.error("docx-to-md: conversion error", err);
		} finally {
			this.converting = false;
		}
	}

	private async saveResult(docxFile: TFile, result: ConversionResult) {
		const parentPath = docxFile.parent?.path ?? "";
		const baseName = docxFile.basename;

		// Save images
		let markdown = result.markdown;
		if (result.images.size > 0) {
			const imageDirName = `${baseName}-${this.settings.imageSubfolder}`;
			const imageDir = joinPath(parentPath, imageDirName);
			await this.ensureFolderRecursive(imageDir);

			for (const [name, data] of result.images) {
				const imgPath = joinPath(imageDir, name);
				await this.writeBinary(imgPath, data);
			}

			// Rewrite image paths from temp subfolder to actual subfolder
			// Use a replacer function to avoid $ interpolation in replacement strings
			const pattern = new RegExp(
				`(!\\[[^\\]]*\\]\\()${escapeRegex(this.settings.imageSubfolder)}/`,
				"g"
			);
			markdown = markdown.replace(pattern, (_match, prefix) => {
				return `${prefix}${imageDirName}/`;
			});
		}

		// Save markdown
		const mdPath = joinPath(parentPath, `${baseName}.md`);
		const existing = this.app.vault.getAbstractFileByPath(mdPath);
		if (existing instanceof TFile) {
			await this.app.vault.modify(existing, markdown);
		} else {
			await this.app.vault.create(mdPath, markdown);
		}
	}

	private async ensureFolderRecursive(path: string) {
		if (this.app.vault.getAbstractFileByPath(path) instanceof TFolder) {
			return;
		}
		const parts = path.split("/");
		let current = "";
		for (const part of parts) {
			current = current ? `${current}/${part}` : part;
			const existing = this.app.vault.getAbstractFileByPath(current);
			if (existing instanceof TFolder) continue;
			if (existing) continue;
			await this.app.vault.createFolder(current);
		}
	}

	private async writeBinary(path: string, data: ArrayBuffer) {
		const existing = this.app.vault.getAbstractFileByPath(path);
		if (existing instanceof TFile) {
			await this.app.vault.modifyBinary(existing, data);
		} else {
			await this.app.vault.createBinary(path, data);
		}
	}
}

function joinPath(dir: string, name: string): string {
	return dir ? `${dir}/${name}` : name;
}

function escapeRegex(s: string): string {
	return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
