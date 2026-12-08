import { Page } from '@playwright/test';

/**
 * POM - Page Object Model para Test Points e Resultados
 * Encapsula a lógica de busca de test points, suites e validação de attachments
 */
export class ADOTestPointsPage {
  private page: Page;
  private baseUrl: string = 'https://dev.azure.com';

  constructor(page: Page) {
    this.page = page;
  }

  /**
   * Faz requisição HTTP com autenticação Basic
   */
  private async makeRequest(url: string, token: string): Promise<any> {
    const auth = Buffer.from(`:${token}`).toString('base64');

    try {
      const response = await this.page.request.get(url, {
        headers: {
          'Authorization': `Basic ${auth}`,
          'Content-Type': 'application/json',
        },
      });

      const status = response.status();
      const ok = response.ok();
      let data: any = {};

      try {
        data = await response.json();
      } catch (e) {
        console.warn(`      ⚠️ Resposta não é JSON válido`);
        const text = await response.text();
        console.warn(`      Resposta (primeiros 200 chars): ${text.substring(0, 200)}`);
      }

      return {
        status,
        ok,
        data,
      };
    } catch (error) {
      console.error(`      ❌ Erro ao fazer requisição:`, error);
      return { status: 0, ok: false, data: {} };
    }
  }

  /**
   * Busca todas as suites de um test plan
   */
  async getSuitesForPlan(
    token: string,
    org: string,
    project: string,
    planId: number
  ): Promise<any[]> {
    try {
      const encodedProject = encodeURIComponent(project);
      const url = `${this.baseUrl}/${org}/${encodedProject}/_apis/testplan/${planId}/suites?api-version=7.0&$top=200`;

      console.log(`\n   📋 Buscando suites para plan ${planId}...`);
      console.log(`      URL: ${url}`);

      const result = await this.makeRequest(url, token);

      console.log(`      Status: ${result.status}`);
      console.log(`      OK: ${result.ok}`);

      if (result.data) {
        console.log(`      Data keys: ${Object.keys(result.data).join(', ')}`);
        console.log(`      Data: ${JSON.stringify(result.data).substring(0, 200)}...`);
      }

      if (result.ok && result.data.value) {
        const suites = result.data.value;
        console.log(`      ✅ ${suites.length} suite(s) encontrada(s)`);
        return suites;
      } else {
        console.log(`      ❌ Nenhuma suite encontrada (value vazio ou erro)`);
        return [];
      }
    } catch (error) {
      console.error(`      ❌ Erro ao buscar suites:`, error);
      return [];
    }
  }

  /**
   * Busca todos os test points de uma suite
   */
  async getTestPointsForSuite(
    token: string,
    org: string,
    project: string,
    planId: number,
    suiteId: number
  ): Promise<any[]> {
    try {
      const encodedProject = encodeURIComponent(project);
      const url = `${this.baseUrl}/${org}/${encodedProject}/_apis/testplan/${planId}/suites/${suiteId}/testpoints?api-version=7.0&$top=200`;
      const result = await this.makeRequest(url, token);

      if (result.ok && result.data.value) {
        return result.data.value;
      }
      return [];
    } catch (error) {
      console.error('Erro ao buscar test points:', error);
      return [];
    }
  }

  /**
   * Filtra test points com status "Passed"
   */
  filterPassedTestPoints(testPoints: any[]): any[] {
    return testPoints.filter((point) => {
      if (!point.results || point.results.length === 0) {
        return false;
      }
      const lastResult = point.results[0];
      return lastResult.outcome === 'Passed';
    });
  }

  /**
   * Busca attachments de um test result
   */
  async getAttachmentsForTestResult(
    token: string,
    org: string,
    project: string,
    runId: number,
    resultId: number
  ): Promise<any[]> {
    try {
      const encodedProject = encodeURIComponent(project);
      const url = `${this.baseUrl}/${org}/${encodedProject}/_apis/testresults/${runId}/attachments?api-version=7.0&resultId=${resultId}`;
      const result = await this.makeRequest(url, token);

      if (result.ok && result.data.value) {
        return result.data.value;
      }
      return [];
    } catch (error) {
      console.error('Erro ao buscar attachments:', error);
      return [];
    }
  }

  /**
   * Mapeia test point para resultado padronizado
   */
  mapTestPointToResult(
    point: any,
    planName: string,
    suiteName: string,
    attachmentCount: number
  ): any {
    const lastResult = point.results[0];
    const testCase = point.testCase;

    return {
      planName,
      planId: point.planId || 'N/A',
      suiteName,
      suiteId: point.suiteId || 'N/A',
      testCaseId: testCase.id,
      testCaseName: testCase.name,
      runId: lastResult.testRun.id,
      resultId: lastResult.id,
      status: lastResult.outcome,
      attachmentCount,
      hasAttachment: attachmentCount > 0,
      executedBy: lastResult.lastRunBy || 'Unknown',
      executedDate: lastResult.completedDate || 'N/A',
    };
  }
}
