import * as fs from 'fs';
import * as path from 'path';

/**
 * Report Manager - cleans and organizes old reports
 */
export class ReportManager {
  private reportsDir: string;
  private oldReportsDir: string;
  private maxRecentReports: number = 3;

  constructor(reportsDir: string = 'ado-reports', maxRecentReports: number = 3) {
    this.reportsDir = reportsDir;
    this.oldReportsDir = path.join(reportsDir, 'old');
    this.maxRecentReports = maxRecentReports;

    // Creates directories if they don't exist
    if (!fs.existsSync(this.reportsDir)) {
      fs.mkdirSync(this.reportsDir, { recursive: true });
    }
    if (!fs.existsSync(this.oldReportsDir)) {
      fs.mkdirSync(this.oldReportsDir, { recursive: true });
    }
  }

  /**
   * Moves old reports to 'old' folder keeping only the most recent ones
   */
  archiveOldReports(): void {
    try {
      console.log('\n📦 Cleaning old reports...');

      // Reads all files from reports directory
      const files = fs.readdirSync(this.reportsDir)
        .filter(file => {
          // Excludes 'old' directory and non-report files
          if (file === 'old') return false;
          return /ado-validation.*\.(json|csv|html)$/.test(file);
        })
        .map(file => ({
          name: file,
          path: path.join(this.reportsDir, file),
          time: fs.statSync(path.join(this.reportsDir, file)).mtime.getTime(),
        }))
        .sort((a, b) => b.time - a.time); // Sorts by most recent

      // If there are more reports than the maximum allowed, moves the old ones
      if (files.length > this.maxRecentReports) {
        const filesToArchive = files.slice(this.maxRecentReports);

        for (const file of filesToArchive) {
          const destPath = path.join(this.oldReportsDir, file.name);
          fs.renameSync(file.path, destPath);
          console.log(`   📁 Moved: ${file.name} → old/`);
        }

        console.log(`   ✅ ${filesToArchive.length} report(s) archived`);
      } else {
        console.log(`   ✅ No reports to archive (${files.length}/${this.maxRecentReports} recent)`);
      }
    } catch (error) {
      console.error('❌ Error archiving reports:', error);
    }
  }

  /**
   * Lists recent reports
   */
  listRecentReports(): string[] {
    try {
      const files = fs.readdirSync(this.reportsDir)
        .filter(file => {
          if (file === 'old') return false;
          return /ado-validation.*\.(json|csv|html)$/.test(file);
        })
        .map(file => ({
          name: file,
          time: fs.statSync(path.join(this.reportsDir, file)).mtime.getTime(),
        }))
        .sort((a, b) => b.time - a.time)
        .map(f => f.name);

      return files;
    } catch (error) {
      console.error('❌ Error listing reports:', error);
      return [];
    }
  }

  /**
   * Returns path to reports directory
   */
  getReportsDir(): string {
    return this.reportsDir;
  }

  /**
   * Returns path to old reports directory
   */
  getOldReportsDir(): string {
    return this.oldReportsDir;
  }
}

export const reportManager = new ReportManager('ado-reports', 3);
