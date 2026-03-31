import { App, PluginSettingTab, Setting } from "obsidian";
import type DocxToMdPlugin from "./main";

export interface DocxToMdSettings {
	imageSubfolder: string;
	preserveStyles: boolean;
}

export const DEFAULT_SETTINGS: DocxToMdSettings = {
	imageSubfolder: "images",
	preserveStyles: true,
};

export class DocxToMdSettingTab extends PluginSettingTab {
	plugin: DocxToMdPlugin;

	constructor(app: App, plugin: DocxToMdPlugin) {
		super(app, plugin);
		this.plugin = plugin;
	}

	display(): void {
		const { containerEl } = this;
		containerEl.empty();

		new Setting(containerEl)
			.setName("Image subfolder")
			.setDesc(
				"Subfolder name for extracted images, placed next to the output Markdown file."
			)
			.addText((text) =>
				text
					.setPlaceholder("images")
					.setValue(this.plugin.settings.imageSubfolder)
					.onChange(async (value) => {
						this.plugin.settings.imageSubfolder =
							value.trim() || "images";
						await this.plugin.saveSettings();
					})
			);

		new Setting(containerEl)
			.setName("Preserve bold/italic styles")
			.setDesc(
				"Keep bold and italic formatting from the DOCX. Turn off to get plain text."
			)
			.addToggle((toggle) =>
				toggle
					.setValue(this.plugin.settings.preserveStyles)
					.onChange(async (value) => {
						this.plugin.settings.preserveStyles = value;
						await this.plugin.saveSettings();
					})
			);
	}
}
