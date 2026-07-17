// ============================================================
//  type-auto-mover / settings
//  Declarative config structure + settings panel
//  Agent Native: config is plain JSON, AI can read/write data.json directly
// ============================================================

import { App, PluginSettingTab, Setting, Notice } from "obsidian";
import type TypeAutoMoverPlugin from "./main";

// ── Data structures ──────────────────────────────────────────────

export interface MoveRule {
	type: string;   // frontmatter type value, e.g. "[[Topic]]"
	folder: string; // target folder path (relative to vault)
}

export interface TypeAutoMoverSettings {
	rules: MoveRule[];
	excludeFolders: string[];  // substring match, e.g. "Drafts" matches "1.1_Drafts"
	triggerDelay: number;      // debounce delay in ms
	enabled: boolean;          // global on/off switch
}

export const DEFAULT_SETTINGS: TypeAutoMoverSettings = {
	rules: [
		{
			type: "[[Topic]]",
			folder: "Notes/Topics",
		},
	],
	excludeFolders: ["Templates", "Archive", "Drafts"],
	triggerDelay: 500,
	enabled: true,
};

// ── Settings panel ──────────────────────────────────────────────

export class TypeAutoMoverSettingTab extends PluginSettingTab {
	plugin: TypeAutoMoverPlugin;

	constructor(app: App, plugin: TypeAutoMoverPlugin) {
		super(app, plugin);
		this.plugin = plugin;
	}

	display(): void {
		const { containerEl } = this;
		containerEl.empty();

		// Global on/off switch
		new Setting(containerEl)
			.setName("Enable auto-move")
			.setDesc("Toggle automatic file moving based on type rules")
			.addToggle((toggle) =>
				toggle
					.setValue(this.plugin.settings.enabled)
					.onChange(async (value) => {
						this.plugin.settings.enabled = value;
						await this.plugin.saveSettings();
					})
			);

		// Debounce delay
		new Setting(containerEl)
			.setName("Trigger delay (ms)")
			.setDesc("Debounce delay to avoid conflicts with Templater")
			.addText((text) =>
				text
					.setValue(String(this.plugin.settings.triggerDelay))
					.onChange(async (value) => {
						const num = parseInt(value, 10);
						if (!isNaN(num) && num >= 0) {
							this.plugin.settings.triggerDelay = num;
							await this.plugin.saveSettings();
						}
					})
			);

		// Exclude folders
		new Setting(containerEl)
			.setName("Exclude folders")
			.setDesc("Comma-separated folder name fragments to exclude")
			.addText((text) =>
				text
					.setValue(this.plugin.settings.excludeFolders.join(", "))
					.onChange(async (value) => {
						this.plugin.settings.excludeFolders = value
							.split(",")
							.map((s) => s.trim())
							.filter(Boolean);
						await this.plugin.saveSettings();
					})
			);

		// Rule list
		containerEl.createEl("h3", { text: "Type → Folder Rules" });

		this.plugin.settings.rules.forEach((rule, index) => {
			const s = new Setting(containerEl)
				.setName(`Rule ${index + 1}`)
				.addText((text) =>
					text
						.setPlaceholder("type, e.g. [[Topic]]")
						.setValue(rule.type)
						.onChange(async (value) => {
							this.plugin.settings.rules[index]!.type = value;
							await this.plugin.saveSettings();
						})
				)
				.addText((text) =>
					text
						.setPlaceholder("folder path")
						.setValue(rule.folder)
						.onChange(async (value) => {
							this.plugin.settings.rules[index]!.folder = value;
							await this.plugin.saveSettings();
						})
				)
				.addButton((btn) =>
					btn.setButtonText("✕").onClick(async () => {
						this.plugin.settings.rules.splice(index, 1);
						await this.plugin.saveSettings();
						this.display();
					})
				);
			s.settingEl.addClass("type-auto-mover-rule");
		});

		// Add-rule button
		new Setting(containerEl).addButton((btn) =>
			btn.setButtonText("+ Add Rule").onClick(async () => {
				this.plugin.settings.rules.push({ type: "", folder: "" });
				await this.plugin.saveSettings();
				this.display();
			})
		);
	}
}
