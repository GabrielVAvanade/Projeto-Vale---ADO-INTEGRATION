import * as fs from 'fs';
import * as path from 'path';

/**
 * Logger para arquivo - registra todos os eventos do teste
 */
export class FileLogger {
  private logDir: string;
  private logFile: string;
  private startTime: Date;

  constructor(logDir: string = 'test-logs') {
    this.logDir = logDir;
    this.startTime = new Date();

    // Cria diretório de logs se não existir
    if (!fs.existsSync(logDir)) {
      fs.mkdirSync(logDir, { recursive: true });
    }

    // Cria arquivo de log com timestamp
    const timestamp = this.startTime.toISOString().replace(/[:.]/g, '-');
    this.logFile = path.join(logDir, `test-${timestamp}.log`);

    // Escreve cabeçalho
    this.writeRaw(`
╔════════════════════════════════════════════════════════════════════╗
║                 ADO TEST VALIDATION - EXECUTION LOG                ║
║                                                                    ║
║ Start Time: ${this.startTime.toLocaleString('pt-BR')}                 ║
╚════════════════════════════════════════════════════════════════════╝
`);
  }

  /**
   * Escreve linha diretamente no arquivo
   */
  private writeRaw(text: string): void {
    try {
      fs.appendFileSync(this.logFile, text, 'utf-8');
    } catch (error) {
      console.error('Erro ao escrever no log:', error);
    }
  }

  /**
   * Log com timestamp
   */
  log(message: string, level: 'INFO' | 'DEBUG' | 'WARN' | 'ERROR' = 'INFO'): void {
    const timestamp = new Date().toISOString();
    const line = `[${timestamp}] [${level}] ${message}\n`;

    // Console
    console.log(line.trim());

    // Arquivo
    this.writeRaw(line);
  }

  /**
   * Inicia seção com separador
   */
  section(title: string): void {
    const separator = '─'.repeat(70);
    this.log('');
    this.log(separator);
    this.log(`📌 ${title}`);
    this.log(separator);
  }

  /**
   * Log de sucesso
   */
  success(message: string): void {
    this.log(`✅ ${message}`, 'INFO');
  }

  /**
   * Log de erro
   */
  error(message: string): void {
    this.log(`❌ ${message}`, 'ERROR');
  }

  /**
   * Log de aviso
   */
  warn(message: string): void {
    this.log(`⚠️  ${message}`, 'WARN');
  }

  /**
   * Log de debug
   */
  debug(message: string): void {
    this.log(`🔍 ${message}`, 'DEBUG');
  }

  /**
   * Log de requisição HTTP
   */
  http(method: string, url: string, status: number, duration: number): void {
    const statusEmoji = status < 300 ? '✅' : status < 400 ? '⚠️ ' : '❌';
    this.log(
      `${statusEmoji} ${method} ${url} → ${status} (${duration}ms)`,
      status < 300 ? 'INFO' : 'WARN'
    );
  }

  /**
   * Log de estatísticas
   */
  stats(label: string, data: Record<string, any>): void {
    this.log('');
    this.log(`📊 ${label}`);
    Object.entries(data).forEach(([key, value]) => {
      this.log(`   ${key}: ${value}`);
    });
  }

  /**
   * Finaliza o log
   */
  finish(exitCode: number = 0): void {
    const endTime = new Date();
    const duration = endTime.getTime() - this.startTime.getTime();

    this.log('');
    this.log('═'.repeat(70));
    this.log(`End Time: ${endTime.toLocaleString('pt-BR')}`);
    this.log(`Duration: ${(duration / 1000).toFixed(2)}s`);
    this.log(`Exit Code: ${exitCode}`);
    this.log('═'.repeat(70));
    this.log('');

    console.log(`\n📄 Log salvo em: ${this.logFile}`);
  }

  /**
   * Retorna o caminho do arquivo de log
   */
  getLogFile(): string {
    return this.logFile;
  }
}

/**
 * Instância global do logger
 */
export const logger = new FileLogger('test-logs');
