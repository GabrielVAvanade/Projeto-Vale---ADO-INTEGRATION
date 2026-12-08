#!/usr/bin/env python3
"""
Script para encontrar todos os testes com status 'Passed' mas sem attachments no ADO
"""

import requests
import base64
import csv
from datetime import datetime
from pathlib import Path

# Carrega o token do .env
env_file = Path("C:/VALE/.env")
token = None

with open(env_file, 'r') as f:
    for line in f:
        if line.startswith("token="):
            token = line.strip().split("=", 1)[1]
            break

if not token:
    print("❌ Token não encontrado no .env")
    exit(1)

print(f"✓ Token carregado: {token[:20]}...")

# Configuração
ORG = "VBM-IT-ADO"
PROJECT = "SAP S4 - Wave 1"
BASE_URL = f"https://dev.azure.com/{ORG}/{PROJECT}"

# Headers de autenticação
auth_string = f":{token}"
auth_bytes = auth_string.encode('ascii')
auth_b64 = base64.b64encode(auth_bytes).decode('ascii')

headers = {
    "Authorization": f"Basic {auth_b64}",
    "Content-Type": "application/json"
}

print("\n🔍 Buscando Test Plans...")

# Pega todos os test plans
plans_url = f"{BASE_URL}/_apis/testplan/plans?api-version=7.0&$top=100"
response = requests.get(plans_url, headers=headers, timeout=30)

if response.status_code != 200:
    print(f"❌ Erro ao buscar plans: {response.status_code}")
    exit(1)

plans = response.json()['value']
print(f"✓ Encontrados {len(plans)} test plans\n")

# Filtra apenas SIT2 e UAT
sit_plans = [p for p in plans if 'SIT' in p['name'] or 'UAT' in p['name']]

print("📋 Planos a processar:")
for plan in sit_plans:
    print(f"   • {plan['name']} (ID: {plan['id']})")
print()

passed_without_attachments = []
total_processed = 0
total_passed = 0

# Processa cada plano
for plan in sit_plans:
    plan_id = plan['id']
    plan_name = plan['name']

    print(f"▶ {plan_name} (ID: {plan_id})")

    try:
        # Pega suites
        suites_url = f"{BASE_URL}/_apis/testplan/{plan_id}/suites?api-version=7.0&$top=200"
        suites_response = requests.get(suites_url, headers=headers, timeout=30)

        if suites_response.status_code != 200:
            print(f"  ⚠ Erro ao buscar suites: {suites_response.status_code}")
            continue

        suites = suites_response.json()['value']
        print(f"  ├─ Suites: {len(suites)}")

        # Processa cada suite
        for suite in suites:
            suite_id = suite['id']
            suite_name = suite['name']

            try:
                # Pega test points
                points_url = f"{BASE_URL}/_apis/testplan/{plan_id}/suites/{suite_id}/testpoints?api-version=7.0&$top=200"
                points_response = requests.get(points_url, headers=headers, timeout=30)

                if points_response.status_code != 200:
                    continue

                points = points_response.json()['value']

                # Processa cada test point
                for point in points:
                    total_processed += 1

                    if 'results' not in point or len(point['results']) == 0:
                        continue

                    last_result = point['results'][0]
                    outcome = last_result.get('outcome', '')

                    if outcome == 'Passed':
                        total_passed += 1

                        test_case_id = point['testCase']['id']
                        test_case_name = point['testCase']['name']
                        run_id = last_result['testRun']['id']
                        result_id = last_result['id']

                        # Verifica attachments
                        attach_url = f"{BASE_URL}/_apis/testresults/{run_id}/attachments?api-version=7.0&resultId={result_id}"

                        try:
                            attach_response = requests.get(attach_url, headers=headers, timeout=10)

                            if attach_response.status_code == 200:
                                attachments = attach_response.json()['value']
                                attach_count = len(attachments)

                                if attach_count == 0:
                                    passed_without_attachments.append({
                                        'Plan': plan_name,
                                        'PlanId': plan_id,
                                        'Suite': suite_name,
                                        'SuiteId': suite_id,
                                        'TestCaseId': test_case_id,
                                        'TestCase': test_case_name,
                                        'RunId': run_id,
                                        'ResultId': result_id,
                                        'Status': 'Passed',
                                        'Attachments': 0
                                    })
                                    print(f"  ⚠ [{test_case_id}] {test_case_name} - SEM ATTACHMENT")
                            elif attach_response.status_code == 404:
                                # 404 significa sem attachments
                                passed_without_attachments.append({
                                    'Plan': plan_name,
                                    'PlanId': plan_id,
                                    'Suite': suite_name,
                                    'SuiteId': suite_id,
                                    'TestCaseId': test_case_id,
                                    'TestCase': test_case_name,
                                    'RunId': run_id,
                                    'ResultId': result_id,
                                    'Status': 'Passed',
                                    'Attachments': 0
                                })
                                print(f"  ⚠ [{test_case_id}] {test_case_name} - SEM ATTACHMENT")
                        except Exception as e:
                            # Se erro ao verificar, assume sem attachment
                            passed_without_attachments.append({
                                'Plan': plan_name,
                                'PlanId': plan_id,
                                'Suite': suite_name,
                                'SuiteId': suite_id,
                                'TestCaseId': test_case_id,
                                'TestCase': test_case_name,
                                'RunId': run_id,
                                'ResultId': result_id,
                                'Status': 'Passed',
                                'Attachments': 0
                            })
                            print(f"  ⚠ [{test_case_id}] {test_case_name} - SEM ATTACHMENT (erro ao verificar)")

            except Exception as e:
                continue

    except Exception as e:
        print(f"  ❌ Erro: {str(e)}")
        continue

    print()

# Resultado final
print("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━")
print("📊 RESULTADO FINAL")
print("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━")
print()
print(f"Total processado: {total_processed} test points")
print(f"Total com Passed: {total_passed}")
print(f"Passed SEM attachments: {len(passed_without_attachments)}")
print()

if passed_without_attachments:
    print("📋 LISTA DE TESTES SEM ATTACHMENT:")
    print()

    # Exibe tabela
    print(f"{'Plan':<30} {'Suite':<40} {'TC ID':<8} {'Test Case':<50} {'Run ID':<8}")
    print("-" * 150)

    for item in passed_without_attachments:
        print(f"{item['Plan']:<30} {item['Suite']:<40} {item['TestCaseId']:<8} {item['TestCase']:<50} {item['RunId']:<8}")

    # Exporta CSV
    timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
    csv_path = f"C:/VALE/passed_without_attachments_{timestamp}.csv"

    with open(csv_path, 'w', newline='', encoding='utf-8') as f:
        writer = csv.DictWriter(f, fieldnames=['Plan', 'PlanId', 'Suite', 'SuiteId', 'TestCaseId', 'TestCase', 'RunId', 'ResultId', 'Status', 'Attachments'])
        writer.writeheader()
        writer.writerows(passed_without_attachments)

    print()
    print(f"✅ Dados exportados: {csv_path}")
else:
    print("✅ Nenhum teste Passed encontrado sem attachments!")

print()
print("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━")
