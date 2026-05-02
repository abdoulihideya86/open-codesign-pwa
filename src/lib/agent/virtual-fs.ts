/**
 * In-memory virtual filesystem for the agent loop.
 * Stores files during a generation session, tracks changes for live preview.
 */
export class VirtualFS {
  private files = new Map<string, string>();
  private changeLog: Array<{ path: string; action: "create" | "update" | "delete"; timestamp: number }> = [];

  readFile(path: string): string | null {
    return this.files.get(path) ?? null;
  }

  writeFile(path: string, content: string): "create" | "update" {
    const exists = this.files.has(path);
    this.files.set(path, content);
    const action = exists ? "update" : "create";
    this.changeLog.push({ path, action, timestamp: Date.now() });
    return action;
  }

  deleteFile(path: string): boolean {
    const existed = this.files.delete(path);
    if (existed) {
      this.changeLog.push({ path, action: "delete", timestamp: Date.now() });
    }
    return existed;
  }

  listFiles(): string[] {
    return Array.from(this.files.keys()).sort();
  }

  hasFile(path: string): boolean {
    return this.files.has(path);
  }

  getChanges(): Array<{ path: string; action: "create" | "update" | "delete"; timestamp: number }> {
    return [...this.changeLog];
  }

  getLatestHtml(): string | null {
    // Try common HTML file names first
    const htmlFiles = ["index.html", "design.html", "page.html"];
    for (const name of htmlFiles) {
      const content = this.files.get(name);
      if (content) return content;
    }
    // Fall back to any .html file
    for (const [path, content] of this.files) {
      if (path.endsWith(".html")) return content;
    }
    // Fall back to any file that looks like HTML
    for (const [, content] of this.files) {
      if (content.includes("<!DOCTYPE") || content.includes("<html")) return content;
    }
    return null;
  }

  clear(): void {
    this.files.clear();
    this.changeLog = [];
  }

  getAllFiles(): Map<string, string> {
    return new Map(this.files);
  }
}
