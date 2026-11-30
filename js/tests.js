/**
 * ============================================================================
 * GARRIDER — EMERGENCY ROOM (SIGAE WEB)
 * Módulo: Bateria dos 6 Testes Obrigatórios + Verificação de Invariantes
 * Executados sempre em instâncias isoladas (nunca alteram os dados administrativos).
 * ============================================================================
 */

(function (global) {
  'use strict';

  function assert(condition, message) {
    if (!condition) {
      throw new Error(message || 'Falha na asserção do teste.');
    }
  }

  const MANDATORY_TESTS = [
    {
      id: 'T1',
      code: 'TESTE 01',
      title: 'Ordem clínica dos pacientes e desempates (Risco -> Chegada -> ID)',
      description: 'Insere pacientes fora de ordem cronológica, repete classificações de risco e horários iguais, comprovando a ordem determinística de chamada.',
      run() {
        const eng = new global.SIGAEEngine();
        eng.registerDoctor({ name: 'Dr. Teste', license: 'CRM-01', status: 'Disponível' });

        // Fora de ordem cronológica, com empates de risco e horário
        const p1 = eng.registerPatient({ name: 'Ana (R3 09:30)', arrivalTime: '09:30', risk: 3 }).patient;
        const p2 = eng.registerPatient({ name: 'Beto (R1 09:15)', arrivalTime: '09:15', risk: 1 }).patient;
        const p3 = eng.registerPatient({ name: 'Caio (R1 09:10)', arrivalTime: '09:10', risk: 1 }).patient;
        const p4 = eng.registerPatient({ name: 'Duda (R1 09:10)', arrivalTime: '09:10', risk: 1 }).patient;
        const p5 = eng.registerPatient({ name: 'Eva (R2 08:00)', arrivalTime: '08:00', risk: 2 }).patient;

        const callOrder = [];
        for (let i = 0; i < 5; i++) {
          const res = eng.callNextPatient('09:40');
          assert(res.ok, 'Falha ao chamar paciente na iteração ' + i);
          callOrder.push(res.patient.id);
          eng.completeAttendance(res.attendance.id, '09:45');
        }

        const expected = [p3.id, p4.id, p2.id, p5.id, p1.id];
        assert(
          JSON.stringify(callOrder) === JSON.stringify(expected),
          `Ordem esperada ${JSON.stringify(expected)}, obtida ${JSON.stringify(callOrder)}`
        );

        const inv = eng.verifyInvariants();
        assert(inv.ok, 'Invariantes violados após Teste 1.');

        return {
          passed: true,
          summary: `Ordem efetiva comprovada: #${callOrder.join(' -> #')} (desempate por chegada e menor ID validado).`,
          metrics: { expected, actual: callOrder, avlRotations: eng.chronologicalTree.getTotalRotations() }
        };
      }
    },
    {
      id: 'T2',
      code: 'TESTE 02',
      title: 'Desempates médicos (Carga -> Última atribuição -> Menor ID)',
      description: 'Cadastra 3 médicos com carga igual (0 concluídas), demonstra desempate por menor ID, depois por última atribuição e por menor número de concluídas.',
      run() {
        const eng = new global.SIGAEEngine();
        const m1 = eng.registerDoctor({ name: 'Médico A', license: 'CRM-A', status: 'Disponível' }).doctor;
        const m2 = eng.registerDoctor({ name: 'Médico B', license: 'CRM-B', status: 'Disponível' }).doctor;
        const m3 = eng.registerDoctor({ name: 'Médico C', license: 'CRM-C', status: 'Disponível' }).doctor;

        for (let i = 0; i < 6; i++) {
          eng.registerPatient({ name: 'Pac ' + (i + 1), arrivalTime: '08:0' + i, risk: 2 });
        }

        // 1ª rodada: todos têm 0 concluídas e lastAssignedOrder = -1 -> vence menor ID (m1 -> m2 -> m3)
        const a1 = eng.callNextPatient('08:10');
        assert(a1.doctor.id === m1.id, '1ª chamada deveria escolher Médico A (menor ID)');
        const a2 = eng.callNextPatient('08:11');
        assert(a2.doctor.id === m2.id, '2ª chamada deveria escolher Médico B');
        const a3 = eng.callNextPatient('08:12');
        assert(a3.doctor.id === m3.id, '3ª chamada deveria escolher Médico C');

        // Conclui na ordem inversa (m3, m2, m1): todos ficam com 1 concluída,
        // mas lastAssignedOrder de m1 (1) < m2 (2) < m3 (3) -> m1 está há mais tempo sem receber paciente!
        eng.completeAttendance(a3.attendance.id);
        eng.completeAttendance(a2.attendance.id);
        eng.completeAttendance(a1.attendance.id);

        const a4 = eng.callNextPatient('08:20');
        assert(a4.doctor.id === m1.id, 'Com 1 concluída cada, deveria vencer m1 (há mais tempo sem atribuição)');
        eng.completeAttendance(a4.attendance.id); // agora m1 tem 2 concluídas; m2 e m3 têm 1

        const a5 = eng.callNextPatient('08:25');
        assert(a5.doctor.id === m2.id, 'Com m1=2, m2=1, m3=1, deveria vencer m2 (menor carga e mais tempo sem atribuição que m3)');

        assert(eng.verifyInvariants().ok, 'Invariantes violados após Teste 2.');

        return {
          passed: true,
          summary: `Sequência de atribuição validada: M#${m1.id} -> M#${m2.id} -> M#${m3.id} -> (empate por tempo: M#${m1.id}) -> (menor carga: M#${m2.id}).`,
          metrics: { sequence: [m1.id, m2.id, m3.id, m1.id, m2.id] }
        };
      }
    },
    {
      id: 'T3',
      code: 'TESTE 03',
      title: 'Atendimentos simultâneos, indisponibilidade e distribuição de carga',
      description: 'Executa atendimentos paralelos, marca médico como indisponível e comprova que médicos ocupados nunca recebem segundo paciente.',
      run() {
        const eng = new global.SIGAEEngine();
        const m1 = eng.registerDoctor({ name: 'Dra. Um', license: 'CRM-1', status: 'Disponível' }).doctor;
        const m2 = eng.registerDoctor({ name: 'Dr. Dois', license: 'CRM-2', status: 'Disponível' }).doctor;
        const m3 = eng.registerDoctor({ name: 'Dra. Três', license: 'CRM-3', status: 'Disponível' }).doctor;

        eng.setDoctorAvailability(m3.id, 'Indisponível');
        for (let i = 0; i < 3; i++) {
          eng.registerPatient({ name: 'Simultâneo ' + (i + 1), arrivalTime: '10:0' + i, risk: 1 });
        }

        const c1 = eng.callNextPatient('10:10');
        const c2 = eng.callNextPatient('10:11');
        assert(c1.ok && c2.ok, 'Duas chamadas simultâneas deveriam suceder.');
        assert(c1.doctor.id !== c2.doctor.id, 'Médico ocupado não pode receber dois pacientes.');

        // Tentativa de alterar médico ocupado para indisponível deve ser bloqueada
        const blockChange = eng.setDoctorAvailability(m1.id, 'Indisponível');
        assert(!blockChange.ok, 'Não deve permitir tornar indisponível médico em atendimento.');

        // Terceira chamada deve falhar pois m1 e m2 estão ocupados e m3 indisponível
        const c3 = eng.callNextPatient('10:12');
        assert(!c3.ok, 'Terceira chamada deveria ser bloqueada sem médicos livres.');
        assert(eng.waitingQueue.size() === 1, '3º paciente deve permanecer na fila.');

        // Libera m2 e conclui -> m2 passa a ter 1 concluída, m3 volta disponível com 0 concluídas
        eng.completeAttendance(c2.attendance.id);
        eng.setDoctorAvailability(m3.id, 'Disponível');

        const c4 = eng.callNextPatient('10:20');
        assert(c4.ok && c4.doctor.id === m3.id, 'm3 (0 concluídas) deve ser escolhido antes de m2 (1 concluída).');
        assert(eng.verifyInvariants().ok, 'Invariantes violados após Teste 3.');

        return {
          passed: true,
          summary: 'Exclusividade simultânea comprovada, bloqueio de indisponibilidade em atendimento ativo e prioridade de carga (0 < 1) validada.',
          metrics: { activeCount: eng.getAttendances('Em atendimento').length }
        };
      }
    },
    {
      id: 'T4',
      code: 'TESTE 04',
      title: 'Ausência de médico disponível preserva fila intacta',
      description: 'Tenta realizar chamada com todos os médicos indisponíveis ou ocupados e comprova que nenhuma estrutura é modificada indevidamente.',
      run() {
        const eng = new global.SIGAEEngine();
        eng.registerDoctor({ name: 'Dr. Fora', license: 'CRM-99', status: 'Indisponível' });
        const p1 = eng.registerPatient({ name: 'Paciente Crítico', arrivalTime: '11:00', risk: 1 }).patient;

        const beforeSize = eng.waitingQueue.size();
        const beforeTop = eng.waitingQueue.peek().id;

        const res = eng.callNextPatient('11:05');
        assert(!res.ok, 'Chamada deveria retornar erro sem médico disponível.');
        assert(eng.waitingQueue.size() === beforeSize, 'Tamanho da fila não pode mudar.');
        assert(eng.waitingQueue.peek().id === beforeTop, 'Topo da fila não pode ser removido.');
        assert(p1.status === 'Aguardando', 'Status do paciente deve permanecer Aguardando.');
        assert(eng.verifyInvariants().ok, 'Invariantes violados após Teste 4.');

        return {
          passed: true,
          summary: 'Chamada rejeitada com segurança: paciente #101 permaneceu no topo da fila e todas as estruturas mantiveram integridade.',
          metrics: { queueSizeBefore: beforeSize, queueSizeAfter: eng.waitingQueue.size() }
        };
      }
    },
    {
      id: 'T5',
      code: 'TESTE 05',
      title: 'Busca O(1), reclassificação, cancelamento e desfazimento sem órfãos',
      description: 'Executa sequência intensa de buscas na Hash, reclassificações no Heap, cancelamentos e desfazimento de chamada comprovando zero duplicações.',
      run() {
        const eng = new global.SIGAEEngine();
        const doc = eng.registerDoctor({ name: 'Dr. Consistência', license: 'CRM-55', status: 'Disponível' }).doctor;

        const p1 = eng.registerPatient({ name: 'Pac Alpha', arrivalTime: '08:00', risk: 4 }).patient;
        const p2 = eng.registerPatient({ name: 'Pac Beta', arrivalTime: '08:05', risk: 3 }).patient;
        const p3 = eng.registerPatient({ name: 'Pac Gama', arrivalTime: '08:10', risk: 5 }).patient;

        // Reclassifica p3 (Risco 5 -> Risco 1): deve subir imediatamente ao topo do heap
        const rec = eng.reclassifyPatient(p3.id, 1);
        assert(rec.ok && eng.waitingQueue.peek().id === p3.id, 'p3 reclassificado para Risco 1 deve assumir o topo.');

        // Busca por ID via CustomHashTable
        const found = eng.findPatientById(p3.id);
        assert(found.ok && found.patient.risk === 1, 'Tabela Hash deve retornar paciente atualizado.');

        // Chama p3 e depois DESFAZ a chamada
        const call = eng.callNextPatient('08:15');
        assert(call.ok && call.patient.id === p3.id, 'Chamada deveria pegar p3.');
        const undo = eng.undoCall(call.attendance.id);
        assert(undo.ok, 'Desfazimento deveria suceder.');
        assert(p3.status === 'Aguardando', 'p3 deve retornar a Aguardando.');
        assert(doc.completedCount === 0, 'Desfazimento não pode incrementar completedCount.');
        assert(doc.lastAssignedOrder === -1, 'Desfazimento deve restaurar lastAssignedOrder anterior.');
        assert(eng.waitingQueue.peek().id === p3.id, 'p3 deve retornar ao topo sem duplicação.');

        // Cancela p2 na espera e verifica remoção da fila
        const canc = eng.cancelPatient(p2.id);
        assert(canc.ok && !eng.waitingQueue.contains(p2.id), 'p2 cancelado não pode permanecer na fila.');
        assert(eng.waitingQueue.size() === 2, 'Fila deve conter exatamente 2 pacientes (p3 e p1).');
        assert(eng.verifyInvariants().ok, 'Invariantes violados após Teste 5.');

        return {
          passed: true,
          summary: 'Reclassificação O(log n), busca Hash, desfazimento integral e cancelamento executados com 0 duplicações e 0 registros órfãos.',
          metrics: { hashSteps: found.trace.steps, remainingQueue: eng.waitingQueue.size() }
        };
      }
    },
    {
      id: 'T6',
      code: 'TESTE 06',
      title: 'Casos adversos: inserções ordenadas na AVL, colisões Hash e rajada de atualizações',
      description: 'Insere 120 pacientes em ordem cronológica estritamente crescente (pior caso para ABB comum), força colisões e resize na Hash e executa 60 reclassificações.',
      run() {
        const eng = new global.SIGAEEngine();
        const t0 = performance.now();

        for (let i = 0; i < 120; i++) {
          const totalMin = 6 * 60 + i * 3;
          const hh = String(Math.floor(totalMin / 60) % 24).padStart(2, '0');
          const mm = String(totalMin % 60).padStart(2, '0');
          eng.registerPatient({
            name: 'Stress #' + (i + 1),
            arrivalTime: hh + ':' + mm,
            risk: (i % 5) + 1
          });
        }

        // 60 reclassificações alternadas no PatientMinHeap
        for (let i = 0; i < 60; i++) {
          const targetId = 101 + i * 2;
          const newRisk = ((i + 2) % 5) + 1;
          const p = eng.patientsById.get(targetId);
          if (p && p.risk !== newRisk) {
            eng.reclassifyPatient(targetId, newRisk);
          }
        }

        const elapsedMs = +(performance.now() - t0).toFixed(2);
        const avlHeight = eng.chronologicalTree.root ? eng.chronologicalTree.root.height : 0;
        const rotations = eng.chronologicalTree.getTotalRotations();
        const hashResizes = eng.patientsById.resizeCount;
        const hashCollisions = eng.patientsById.collisions;
        const loadFactor = +eng.patientsById.getLoadFactor().toFixed(2);

        // Em ABB comum 120 inserções ordenadas gerariam altura 120; na AVL deve ser <= 1.44 * log2(122) (~10)
        assert(avlHeight <= 9, `Altura AVL esperada <= 9 para 120 nós, obtida ${avlHeight}`);
        assert(rotations > 50, 'AVL deveria executar dezenas de rotações em entrada ordenada.');
        assert(hashResizes >= 2, 'Tabela Hash deveria redimensionar dinamicamente com 120 registros.');
        assert(eng.verifyInvariants().ok, 'Invariantes violados no teste de estresse.');

        return {
          passed: true,
          summary: `120 inserções ordenadas mantiveram altura AVL = ${avlHeight} (vs. 120 em ABB degenerada) com ${rotations} rotações; Hash redimensionou ${hashResizes}x (fator ${loadFactor}, ${hashCollisions} colisões) em ${elapsedMs} ms.`,
          metrics: { n: 120, avlHeight, rotations, hashResizes, hashCollisions, loadFactor, elapsedMs }
        };
      }
    }
  ];

  function runAllMandatoryTests() {
    const results = [];
    for (let i = 0; i < MANDATORY_TESTS.length; i++) {
      const test = MANDATORY_TESTS[i];
      const started = performance.now();
      try {
        const res = test.run();
        results.push({
          id: test.id,
          code: test.code,
          title: test.title,
          description: test.description,
          passed: !!res.passed,
          summary: res.summary,
          metrics: res.metrics || {},
          durationMs: +(performance.now() - started).toFixed(2)
        });
      } catch (err) {
        results.push({
          id: test.id,
          code: test.code,
          title: test.title,
          description: test.description,
          passed: false,
          summary: 'FALHA: ' + (err && err.message ? err.message : String(err)),
          metrics: {},
          durationMs: +(performance.now() - started).toFixed(2)
        });
      }
    }
    return results;
  }

  global.GarridTests = {
    MANDATORY_TESTS,
    runAllMandatoryTests
  };
})(typeof window !== 'undefined' ? window : globalThis);
