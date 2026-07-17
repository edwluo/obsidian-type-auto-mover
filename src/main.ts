// ============================================================
//  type-auto-mover / main
//  Automatically moves notes to a target folder based on frontmatter type
//
//  Agent Native design:
//  - Core logic moveFileByType() is decoupled from UI events
//  - Exposes a Command API for Claude Code (or any agent) to call
//  - Config is declarative JSON (data.json can be edited directly)
// ============================================================

import {
	Plugin,
	TFile,
	TFolder,
	Notice,
	debounce,
	normalizePath,
} from "obsidian";
import {
	TypeAutoMoverSettings,
	DEFAULT_SETTINGS,
	TypeAutoMoverSettingTab,
} from "./settings";

export default class TypeAutoMoverPlugin extends Plugin {
	settings: TypeAutoMoverSettings = DEFAULT_SETTINGS;
	private debouncedHandler!: ReturnType<typeof debounce>;

	async onload(): Promise<void> {
		await this.loadSettings();
		this.addSettingTab(new TypeAutoMoverSettingTab(this.app, this));

		this.debouncedHandler = debounce(
			(file: TFile) => this.handleMetadataChange(file),
			this.settings.triggerDelay,
			true
		);

		this.registerEvent(
			this.app.metadataCache.on("changed", (file) => {
				if (this.settings.enabled && file instanceof TFile) {
					this.debouncedHandler(file);
				}
			})
		);

		// Agent Native: expose commands for AI / command palette use
		this.addCommand({
			id: "move-current-file-by-type",
			name: "Move current file by type rule",
			callback: async () => {
				const file = this.app.workspace.getActiveFile();
				if (file) {
					const moved = await this.moveFileByType(file);
					if (!moved) new Notice("No matching rule for this file");
				}
			},
		});

		this.addCommand({
			id: "scan-and-move-all",
			name: "Scan all files and move by type rules",
			callback: async () => {
				const count = await this.scanAndMoveAll();
				new Notice(`Moved ${count} file(s)`);
			},
		});
	}

	// ── Core engine (decoupled from UI) ──────────────────────────────

	getFileType(file: TFile): string | null {
		const cache = this.app.metadataCache.getFileCache(file);
		if (!cache?.frontmatter) return null;

		const raw = cache.frontmatter["type"];
		if (!raw) return null;

		if (typeof raw === "string") return raw;
		if (Array.isArray(raw) && raw.length > 0) return String(raw[0]);
		return null;
	}

	isExcluded(file: TFile): boolean {
		const parts = file.path.split("/");
		return this.settings.excludeFolders.some((exc) =>
			parts.some((p) => p.includes(exc))
		);
	}

	findMatchingRule(typeVal: string): { type: string; folder: string } | null {
		return (
			this.settings.rules.find(
				(r) => typeVal.includes(r.type) || r.type === typeVal
			) ?? null
		);
	}

	async moveFileByType(file: TFile): Promise<boolean> {
		const typeVal = this.getFileType(file);
		if (!typeVal) return false;
		if (this.isExcluded(file)) return false;

		const rule = this.findMatchingRule(typeVal);
		if (!rule) return false;

		const targetFolder = normalizePath(rule.folder);
		if (file.path.startsWith(targetFolder + "/")) return false;

		const newPath = normalizePath(`${targetFolder}/${file.name}`);

		if (this.app.vault.getAbstractFileByPath(newPath)) {
			new Notice(
				`⚠ Cannot move "${file.name}": already exists in ${rule.folder}`
			);
			return false;
		}

		await this.ensureFolder(targetFolder);
		await this.app.fileManager.renameFile(file, newPath);
		new Notice(`Moved "${file.name}" → ${rule.folder}`);
		return true;
	}

	async scanAndMoveAll(): Promise<number> {
		const files = this.app.vault.getMarkdownFiles();
		let count = 0;
		for (const file of files) {
			if (await this.moveFileByType(file)) count++;
		}
		return count;
	}

	private async ensureFolder(path: string): Promise<void> {
		const existing = this.app.vault.getAbstractFileByPath(path);
		if (existing instanceof TFolder) return;
		await this.app.vault.createFolder(path).catch(() => {});
	}

	// ── Event handling ──────────────────────────────────────────

	private async handleMetadataChange(file: TFile): Promise<void> {
		if (!file.path.endsWith(".md")) return;
		await this.moveFileByType(file);
	}

	// ── Settings persistence ────────────────────────────────────────

	async loadSettings(): Promise<void> {
		this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
	}

	async saveSettings(): Promise<void> {
		await this.saveData(this.settings);
	}
}