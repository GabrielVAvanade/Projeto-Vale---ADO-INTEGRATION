import { Page } from '@playwright/test';

/**
 * POM - Page Object Model para ADO Login
 * Encapsula toda a lógica de autenticação e validação de token
 */
export class ADOLoginPage {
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

    const response = await this.page.request.get(url, {
      headers: {
        'Authorization': `Basic ${auth}`,
        'Content-Type': 'application/json',
      },
    });

    return {
      status: response.status(),
      ok: response.ok(),
      data: await response.json().catch(() => ({})),
    };
  }

  /**
   * Valida a conexão com ADO usando o token
   */
  async validateTokenConnection(token: string, org: string): Promise<boolean> {
    try {
      console.log(`\n📌 Validando token para organização: ${org}`);

      const url = `${this.baseUrl}/${org}/_apis/projects?api-version=7.0`;
      console.log(`   Endpoint: ${url}`);

      const result = await this.makeRequest(url, token);

      console.log(`   Status: ${result.status}`);
      console.log(`   OK: ${result.ok}`);

      if (result.ok && result.status === 200) {
        console.log(`   ✅ Token válido!`);
        return true;
      } else {
        console.log(`   ❌ Token inválido ou erro na resposta`);
        return false;
      }
    } catch (error) {
      console.error('❌ Erro ao validar token:', error);
      return false;
    }
  }

  /**
   * Busca todos os test plans de um projeto
   */
  async getTestPlans(
    token: string,
    org: string,
    project: string
  ): Promise<any[]> {
    try {
      console.log(`\n📌 Buscando Test Plans para projeto: ${project}`);

      const encodedProject = encodeURIComponent(project);
      const url = `${this.baseUrl}/${org}/${encodedProject}/_apis/testplan/plans?api-version=7.0&$top=100`;
      console.log(`   Endpoint: ${url}`);

      const result = await this.makeRequest(url, token);

      console.log(`   Status: ${result.status}`);
      console.log(`   OK: ${result.ok}`);

      if (result.data) {
        console.log(`   Data keys: ${Object.keys(result.data).join(', ')}`);
        if (result.data.value) {
          console.log(`   ✅ ${result.data.value.length} planos encontrados`);
        }
      }

      if (result.ok && result.data.value) {
        const plans = result.data.value;
        console.log(`   Total de planos: ${plans.length}`);
        return plans;
      } else {
        console.log(`   ❌ Erro ao buscar planos ou resposta vazia`);
        return [];
      }
    } catch (error) {
      console.error('❌ Erro ao buscar test plans:', error);
      return [];
    }
  }

  /**
   * Filtra planos que contêm 'SIT' ou 'UAT' no nome (exclui Master e DO NOT EXECUTE)
   */
  filterTestPlans(plans: any[]): any[] {
    const filtered = plans.filter((plan) => {
      // Inclui apenas SIT ou UAT
      const isSitOrUat =
        plan.name.includes('SIT') ||
        plan.name.includes('UAT') ||
        plan.name.includes('sit') ||
        plan.name.includes('uat');

      // Exclui Master e DO NOT EXECUTE (planos vazios ou não executáveis)
      const isNotMaster = !plan.name.includes('Master');
      const isNotDoNotExecute = !plan.name.includes('DO NOT EXECUTE');

      return isSitOrUat && isNotMaster && isNotDoNotExecute;
    });

    console.log(`   🎯 Planos SIT/UAT filtrados: ${filtered.length}`);
    filtered.forEach((plan) => {
      console.log(`      • ${plan.name} (ID: ${plan.id})`);
    });

    return filtered;
  }
}
