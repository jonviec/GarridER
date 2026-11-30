/**
 * ============================================================================
 * GARRIDER — EMERGENCY ROOM (SIGAE WEB)
 * Módulo: Motor de Regras de Negócio e Consistência (SIGAEEngine)
 * Universidade de Vassouras | Engenharia de Software | Estrutura de Dados Avançados
 * ============================================================================
 */

(function (global) {
  'use strict';

  const RISK_LEVELS = {
    1: { level: 1, label: 'Emergência', color: '#E11D48', desc: 'Risco imediato à vida — prioridade máxima absoluta.' },
    2: { level: 2, label: 'Muito urgente', color: '#EA580C', desc: 'Gravidade elevada — atendimento prioritário.' },
    3: { level: 3, label: 'Urgente', color: '#D97706', desc: 'Quadro agudo estável que exige avaliação clínica.' },
    4: { level: 4, label: 'Pouco urgente', color: '#16A34A', desc: 'Condição de baixa complexidade sem risco imediato.' },
    5: { level: 5, label: 'Não urgente', color: '#2563EB', desc: 'Demanda simples ou ambulatorial de rotina.' }
  };

  function parseTimeToMinutes(timeStr) {
    if (typeof timeStr !== 'string') return null;
    const match = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(timeStr.trim());
    if (!match) return null;
    return parseInt(match[1], 10) * 60 + parseInt(match[2], 10);
  }

  function formatMinutes(mins) {
    const h = Math.floor(mins / 60) % 24;
    const m = mins % 60;
    return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
  }

  function nowHHMM() {
    const d = new Date();
    return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  }

  class SIGAEEngine {
    constructor() {
      this._initStructures();
      this.listeners = [];
      this._syncEnabled = false;
      this._isHydrating = false;
      this._suppressBroadcast = false;
      this._tabId = 'tab_' + Math.random().toString(36).slice(2) + '_' + Date.now();
      this._channel = null;
      this._storageKey = 'garrider_sigae_state_v1';
      this._channelName = 'garrider_sigae_sync_v1';
    }

    enableCrossTabSync() {
      if (this._syncEnabled) return;
      this._syncEnabled = true;

      const handleIncoming = (payload) => {
        if (!payload || payload.tabId === this._tabId) return;
        this.importStateSnapshot(payload, true);
      };

      try {
        if (typeof BroadcastChannel !== 'undefined') {
          this._channel = new BroadcastChannel(this._channelName);
          this._channel.onmessage = (ev) => handleIncoming(ev.data);
        }
      } catch (e) {}

      try {
        window.addEventListener('storage', (ev) => {
          if (ev.key === this._storageKey && ev.newValue) {
            try {
              const parsed = JSON.parse(ev.newValue);
              handleIncoming(parsed);
            } catch (err) {}
          }
        });
      } catch (e) {}
    }

    exportStateSnapshot(eventType = 'SYNC', detail = null) {
      const patients = this.patientsById.values().map((p) => ({ ...p }));
      const doctors = this.doctorsById.values().map((d) => ({ ...d }));
      const attendances = this.attendancesById.values().map((a) => ({ ...a }));
      let hiPatId = null;
      let hiDocId = null;
      if (detail) {
        if (detail.patient && typeof detail.patient.id === 'number') hiPatId = detail.patient.id;
        else if (typeof detail.id === 'number' && detail.arrivalMinutes !== undefined) hiPatId = detail.id;

        if (detail.doctor && typeof detail.doctor.id === 'number') hiDocId = detail.doctor.id;
        else if (typeof detail.id === 'number' && detail.license !== undefined) hiDocId = detail.id;
      }
      return {
        version: 1,
        tabId: this._tabId,
        updatedAt: Date.now(),
        lastEventType: eventType,
        lastMessage: this.logs.length > 0 ? this.logs[0].message : '',
        highlightPatientId: hiPatId,
        highlightDoctorId: hiDocId,
        patientSeq: this.patientSeq,
        doctorSeq: this.doctorSeq,
        attendanceSeq: this.attendanceSeq,
        assignmentSeq: this.assignmentSeq,
        patients,
        doctors,
        attendances,
        logs: this.logs.slice(0, 80)
      };
    }

    _broadcastState(eventType, detail) {
      if (!this._syncEnabled || this._isHydrating || this._suppressBroadcast) return;
      const snap = this.exportStateSnapshot(eventType, detail);
      try {
        localStorage.setItem(this._storageKey, JSON.stringify(snap));
      } catch (e) {}
      try {
        if (this._channel) this._channel.postMessage(snap);
      } catch (e) {}
    }

    importStateSnapshot(snap, notifyListeners = true) {
      if (!snap || !Array.isArray(snap.patients) || !Array.isArray(snap.doctors)) return false;
      this._isHydrating = true;
      try {
        this._initStructures();
        this.patientSeq = typeof snap.patientSeq === 'number' ? snap.patientSeq : 100;
        this.doctorSeq = typeof snap.doctorSeq === 'number' ? snap.doctorSeq : 0;
        this.attendanceSeq = typeof snap.attendanceSeq === 'number' ? snap.attendanceSeq : 0;
        this.assignmentSeq = typeof snap.assignmentSeq === 'number' ? snap.assignmentSeq : 0;
        this.logs = Array.isArray(snap.logs) ? snap.logs.map((l) => ({ ...l })) : [];

        // Reconstroi integralmente utilizando as 4 estruturas proprias (Hash, AVL, PatientMinHeap, DoctorMinHeap)
        for (let i = 0; i < snap.patients.length; i++) {
          const p = { ...snap.patients[i] };
          this.patientsById.set(p.id, p);
          this.chronologicalTree.insert(p);
          if (p.status === 'Aguardando') {
            this.waitingQueue.insert(p);
          }
        }
        for (let i = 0; i < snap.doctors.length; i++) {
          const d = { ...snap.doctors[i] };
          this.doctorsById.set(d.id, d);
          if (d.status === 'Disponível') {
            this.availableDoctors.insert(d);
          }
        }
        if (Array.isArray(snap.attendances)) {
          for (let i = 0; i < snap.attendances.length; i++) {
            const a = { ...snap.attendances[i] };
            this.attendancesById.set(a.id, a);
          }
        }
      } finally {
        this._isHydrating = false;
      }

      if (notifyListeners) {
        this._notify('REMOTE_SYNC', {
          lastEventType: snap.lastEventType,
          lastMessage: snap.lastMessage,
          highlightPatientId: snap.highlightPatientId || null,
          highlightDoctorId: snap.highlightDoctorId || null
        });
      }
      return true;
    }

    loadSharedStateOrSeed() {
      try {
        const raw = localStorage.getItem(this._storageKey);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && parsed.version === 1 && Array.isArray(parsed.patients) && Array.isArray(parsed.doctors)) {
            if (this.importStateSnapshot(parsed, false)) {
              return true;
            }
          }
        }
      } catch (e) {}
      this.seedInitialScenario();
      return false;
    }

    _initStructures() {
      const S = global.GarridStructures;
      this.patientsById = new S.CustomHashTable(17);
      this.doctorsById = new S.CustomHashTable(11);
      this.attendancesById = new S.CustomHashTable(17);
      this.chronologicalTree = new S.AVLTree();
      this.waitingQueue = new S.PatientMinHeap();
      this.availableDoctors = new S.DoctorMinHeap();

      this.patientSeq = 100;
      this.doctorSeq = 0;
      this.attendanceSeq = 0;
      this.assignmentSeq = 0; // Ordem monotônica de atribuição de pacientes aos médicos
      this.logs = [];
    }

    subscribe(fn) {
      this.listeners.push(fn);
      return () => {
        this.listeners = this.listeners.filter((l) => l !== fn);
      };
    }

    _notify(eventType, detail) {
      if (eventType !== 'REMOTE_SYNC' && !this._isHydrating && !this._suppressBroadcast) {
        this._broadcastState(eventType, detail);
      }
      for (let i = 0; i < this.listeners.length; i++) {
        try {
          this.listeners[i](eventType, detail);
        } catch (err) {
          console.error('Listener error:', err);
        }
      }
    }

    _log(type, message, meta = null) {
      const entry = {
        seq: this.logs.length + 1,
        timestamp: nowHHMM(),
        type,
        message,
        meta
      };
      this.logs.unshift(entry);
      if (this.logs.length > 250) this.logs.pop();
      return entry;
    }

    /* ========================================================================
     * PACIENTES E TRIAGEM
     * ======================================================================== */
    registerPatient({ name, arrivalTime, risk }) {
      const cleanName = String(name || '').trim();
      if (!cleanName) {
        return { ok: false, error: 'Informe o nome do paciente.' };
      }
      const arrivalMinutes = parseTimeToMinutes(arrivalTime);
      if (arrivalMinutes === null) {
        return { ok: false, error: 'Horário de chegada inválido. Utilize o formato HH:MM (ex.: 08:45).' };
      }
      const riskNum = parseInt(risk, 10);
      if (!RISK_LEVELS[riskNum]) {
        return { ok: false, error: 'Classificação de risco inválida. Selecione entre 1 e 5.' };
      }

      const id = ++this.patientSeq;
      const patient = {
        id,
        code: 'P-' + id,
        name: cleanName,
        arrivalTime: formatMinutes(arrivalMinutes),
        arrivalMinutes,
        risk: riskNum,
        status: 'Aguardando',
        activeAttendanceId: null
      };

      const hashTrace = this.patientsById.set(id, patient);
      const avlEvents = this.chronologicalTree.insert(patient);
      const heapEvents = this.waitingQueue.insert(patient);

      this._log(
        'PATIENT_REGISTER',
        `Paciente #${id} (${cleanName}) cadastrado com Risco ${riskNum} (${RISK_LEVELS[riskNum].label}) às ${patient.arrivalTime}.`,
        { id, hashTrace, avlEvents, heapEvents }
      );
      this._notify('PATIENT_REGISTER', patient);

      return { ok: true, patient, traces: { hashTrace, avlEvents, heapEvents } };
    }

    findPatientById(rawId) {
      const cleaned = String(rawId || '').replace(/^P-/i, '').trim();
      const id = parseInt(cleaned, 10);
      if (isNaN(id)) {
        return { ok: false, error: 'Identificador numérico inválido.' };
      }
      const patient = this.patientsById.get(id);
      const trace = this.patientsById.lastTrace;
      if (!patient) {
        return { ok: false, error: `Paciente #${id} não encontrado na Tabela Hash.`, trace };
      }
      return { ok: true, patient, trace };
    }

    reclassifyPatient(patientId, newRisk) {
      const id = parseInt(patientId, 10);
      const riskNum = parseInt(newRisk, 10);
      if (!RISK_LEVELS[riskNum]) {
        return { ok: false, error: 'Novo nível de risco inválido (use 1 a 5).' };
      }
      const patient = this.patientsById.get(id);
      if (!patient) {
        return { ok: false, error: `Paciente #${id} não localizado.` };
      }
      if (patient.status === 'Concluído' || patient.status === 'Cancelado') {
        return { ok: false, error: `Não é permitido reclassificar paciente com situação "${patient.status}".` };
      }
      if (patient.risk === riskNum) {
        return { ok: false, error: `Paciente #${id} já possui classificação de risco ${riskNum}.` };
      }

      const oldRisk = patient.risk;
      patient.risk = riskNum;

      let heapEvents = [];
      if (patient.status === 'Aguardando') {
        this.waitingQueue.updateKey(id, patient);
        heapEvents = this.waitingQueue.lastEvents;
      }

      this._log(
        'PATIENT_RECLASSIFY',
        `Paciente #${id} (${patient.name}) reclassificado de Risco ${oldRisk} para Risco ${riskNum} (${RISK_LEVELS[riskNum].label}).`,
        { id, oldRisk, newRisk: riskNum, heapEvents }
      );
      this._notify('PATIENT_RECLASSIFY', patient);

      return { ok: true, patient, oldRisk, newRisk: riskNum, heapEvents };
    }

    cancelPatient(patientId) {
      const id = parseInt(patientId, 10);
      const patient = this.patientsById.get(id);
      if (!patient) {
        return { ok: false, error: `Paciente #${id} não localizado.` };
      }
      if (patient.status === 'Concluído' || patient.status === 'Cancelado') {
        return { ok: false, error: `Paciente #${id} já está "${patient.status}".` };
      }

      if (patient.status === 'Em atendimento' && patient.activeAttendanceId !== null) {
        return this.cancelAttendance(patient.activeAttendanceId);
      }

      this.waitingQueue.removeByKey(id);
      const heapEvents = this.waitingQueue.lastEvents;
      patient.status = 'Cancelado';

      this._log(
        'PATIENT_CANCEL',
        `Paciente #${id} (${patient.name}) cancelado e removido da fila de espera.`,
        { id, heapEvents }
      );
      this._notify('PATIENT_CANCEL', patient);

      return { ok: true, patient, heapEvents };
    }

    /* ========================================================================
     * EQUIPE MÉDICA
     * ======================================================================== */
    registerDoctor({ name, license, status = 'Disponível' }) {
      const cleanName = String(name || '').trim();
      const cleanLicense = String(license || '').trim();
      if (!cleanName) {
        return { ok: false, error: 'Informe o nome do médico clínico.' };
      }
      if (!cleanLicense) {
        return { ok: false, error: 'Informe o registro profissional do médico.' };
      }
      if (status !== 'Disponível' && status !== 'Indisponível') {
        return { ok: false, error: 'Situação inicial permitida: Disponível ou Indisponível.' };
      }

      const id = ++this.doctorSeq;
      const doctor = {
        id,
        code: 'M-' + String(id).padStart(2, '0'),
        name: cleanName,
        license: cleanLicense,
        status,
        completedCount: 0,
        lastAssignedOrder: -1, // -1 = nunca recebeu paciente (prioridade no desempate)
        lastAssignedTime: null,
        activeAttendanceId: null
      };

      this.doctorsById.set(id, doctor);
      let heapEvents = [];
      if (status === 'Disponível') {
        heapEvents = this.availableDoctors.insert(doctor);
      }

      this._log(
        'DOCTOR_REGISTER',
        `Médico #${id} (${cleanName} — ${cleanLicense}) cadastrado como ${status}.`,
        { id, heapEvents }
      );
      this._notify('DOCTOR_REGISTER', doctor);

      return { ok: true, doctor, heapEvents };
    }

    setDoctorAvailability(doctorId, newStatus) {
      const id = parseInt(doctorId, 10);
      const doctor = this.doctorsById.get(id);
      if (!doctor) {
        return { ok: false, error: `Médico #${id} não encontrado.` };
      }
      if (doctor.status === 'Em atendimento') {
        return {
          ok: false,
          error: `${doctor.name} está em atendimento ativo. Conclua, cancele ou desfaça o atendimento antes de alterar a disponibilidade.`
        };
      }
      if (newStatus !== 'Disponível' && newStatus !== 'Indisponível') {
        return { ok: false, error: 'Situação inválida. Utilize Disponível ou Indisponível.' };
      }
      if (doctor.status === newStatus) {
        return { ok: false, error: `${doctor.name} já está "${newStatus}".` };
      }

      doctor.status = newStatus;
      let heapEvents = [];
      if (newStatus === 'Disponível') {
        heapEvents = this.availableDoctors.insert(doctor);
      } else {
        this.availableDoctors.removeByKey(id);
        heapEvents = this.availableDoctors.lastEvents;
      }

      this._log(
        'DOCTOR_STATUS',
        `Disponibilidade de ${doctor.name} (#${id}) alterada para ${newStatus}.`,
        { id, newStatus, heapEvents }
      );
      this._notify('DOCTOR_STATUS', doctor);

      return { ok: true, doctor, heapEvents };
    }

    /* ========================================================================
     * CHAMADA E ATENDIMENTOS SIMULTÂNEOS
     * ======================================================================== */
    callNextPatient(customStartTime = null) {
      if (this.waitingQueue.isEmpty()) {
        return { ok: false, error: 'Não há pacientes aguardando na fila prioritária.' };
      }
      if (this.availableDoctors.isEmpty()) {
        // Regra crítica do PDF: se não houver médico disponível, NÃO remover o paciente da fila
        this._log(
          'CALL_BLOCKED',
          'Chamada bloqueada: nenhum médico disponível. Fila de pacientes preservada intacta.'
        );
        return {
          ok: false,
          error: 'Nenhum médico disponível no momento. O paciente prioritário permaneceu na fila sem alterações.'
        };
      }

      const patient = this.waitingQueue.extractMin();
      const patientHeapEvents = this.waitingQueue.lastEvents;

      const doctor = this.availableDoctors.extractMin();
      const doctorHeapEvents = this.availableDoctors.lastEvents;

      const prevLastAssignedOrder = doctor.lastAssignedOrder;
      const prevLastAssignedTime = doctor.lastAssignedTime;

      const startTime = customStartTime && parseTimeToMinutes(customStartTime) !== null
        ? customStartTime
        : nowHHMM();

      this.assignmentSeq++;
      doctor.lastAssignedOrder = this.assignmentSeq;
      doctor.lastAssignedTime = startTime;
      doctor.status = 'Em atendimento';

      patient.status = 'Em atendimento';

      const attendanceId = ++this.attendanceSeq;
      const attendance = {
        id: attendanceId,
        code: 'AT-' + String(attendanceId).padStart(3, '0'),
        patientId: patient.id,
        doctorId: doctor.id,
        startTime,
        endTime: null,
        status: 'Em atendimento',
        prevLastAssignedOrder,
        prevLastAssignedTime,
        assignedOrder: this.assignmentSeq
      };

      patient.activeAttendanceId = attendanceId;
      doctor.activeAttendanceId = attendanceId;
      this.attendancesById.set(attendanceId, attendance);

      this._log(
        'CALL_NEXT',
        `Chamada ${attendance.code}: Paciente #${patient.id} (${patient.name}, Risco ${patient.risk}) atribuído a ${doctor.name} (#${doctor.id}, ${doctor.completedCount} concluídas).`,
        { attendanceId, patientId: patient.id, doctorId: doctor.id, patientHeapEvents, doctorHeapEvents }
      );
      this._notify('CALL_NEXT', { attendance, patient, doctor });

      return { ok: true, attendance, patient, doctor, patientHeapEvents, doctorHeapEvents };
    }

    completeAttendance(attendanceId, customEndTime = null) {
      const id = parseInt(attendanceId, 10);
      const att = this.attendancesById.get(id);
      if (!att || att.status !== 'Em atendimento') {
        return { ok: false, error: `Atendimento #${id} não está ativo.` };
      }

      const patient = this.patientsById.get(att.patientId);
      const doctor = this.doctorsById.get(att.doctorId);

      att.status = 'Concluído';
      att.endTime = customEndTime || nowHHMM();

      patient.status = 'Concluído';
      patient.activeAttendanceId = null;

      // Regra obrigatória: somente após conclusão incrementa o contador do médico
      doctor.completedCount++;
      doctor.status = 'Disponível';
      doctor.activeAttendanceId = null;

      const doctorHeapEvents = this.availableDoctors.insert(doctor);

      this._log(
        'ATTENDANCE_COMPLETE',
        `Atendimento ${att.code} concluído: ${patient.name} (#${patient.id}) liberado; ${doctor.name} soma agora ${doctor.completedCount} consulta(s) concluída(s).`,
        { attendanceId: id, doctorHeapEvents }
      );
      this._notify('ATTENDANCE_COMPLETE', { attendance: att, patient, doctor });

      return { ok: true, attendance: att, patient, doctor, doctorHeapEvents };
    }

    cancelAttendance(attendanceId) {
      const id = parseInt(attendanceId, 10);
      const att = this.attendancesById.get(id);
      if (!att || att.status !== 'Em atendimento') {
        return { ok: false, error: `Atendimento #${id} não está ativo.` };
      }

      const patient = this.patientsById.get(att.patientId);
      const doctor = this.doctorsById.get(att.doctorId);

      att.status = 'Cancelado';
      att.endTime = nowHHMM();

      patient.status = 'Cancelado';
      patient.activeAttendanceId = null;

      // Regra obrigatória: cancelamento NÃO incrementa completedCount.
      // Política documentada: lastAssignedOrder é preservado pois a chamada efetiva ocorreu.
      doctor.status = 'Disponível';
      doctor.activeAttendanceId = null;

      const doctorHeapEvents = this.availableDoctors.insert(doctor);

      this._log(
        'ATTENDANCE_CANCEL',
        `Atendimento ${att.code} cancelado: ${patient.name} (#${patient.id}) cancelado; ${doctor.name} retornou à escala sem acréscimo de consultas concluídas.`,
        { attendanceId: id, doctorHeapEvents }
      );
      this._notify('ATTENDANCE_CANCEL', { attendance: att, patient, doctor });

      return { ok: true, attendance: att, patient, doctor, doctorHeapEvents };
    }

    undoCall(attendanceId) {
      const id = parseInt(attendanceId, 10);
      const att = this.attendancesById.get(id);
      if (!att || att.status !== 'Em atendimento') {
        return { ok: false, error: `Atendimento #${id} não está ativo para desfazimento.` };
      }

      const patient = this.patientsById.get(att.patientId);
      const doctor = this.doctorsById.get(att.doctorId);

      att.status = 'Desfeito';
      att.endTime = nowHHMM();

      // Paciente volta à fila com seus dados originais (ID, chegada e risco), sem duplicação
      patient.status = 'Aguardando';
      patient.activeAttendanceId = null;
      const patientHeapEvents = this.waitingQueue.insert(patient);

      // Médico volta a Disponível sem incrementar completedCount e com última atribuição restaurada
      doctor.status = 'Disponível';
      doctor.activeAttendanceId = null;
      doctor.lastAssignedOrder = att.prevLastAssignedOrder;
      doctor.lastAssignedTime = att.prevLastAssignedTime;
      const doctorHeapEvents = this.availableDoctors.insert(doctor);

      this._log(
        'ATTENDANCE_UNDO',
        `Chamada ${att.code} desfeita: ${patient.name} (#${patient.id}) devolvido à fila prioritária e ${doctor.name} restaurado ao estado anterior sem acréscimo de carga.`,
        { attendanceId: id, patientHeapEvents, doctorHeapEvents }
      );
      this._notify('ATTENDANCE_UNDO', { attendance: att, patient, doctor });

      return { ok: true, attendance: att, patient, doctor, patientHeapEvents, doctorHeapEvents };
    }

    /* ========================================================================
     * CONSULTAS, ESTATÍSTICAS E VERIFICAÇÃO DE INVARIANTES
     * ======================================================================== */
    getChronologicalPatients() {
      return this.chronologicalTree.inOrder();
    }

    getPriorityQueue() {
      return this.waitingQueue.toOrderedList();
    }

    getAllDoctors() {
      const list = this.doctorsById.values();
      // Ordenação apenas de exibição visual por ID crescente (usando insertion sort próprio)
      for (let i = 1; i < list.length; i++) {
        const key = list[i];
        let j = i - 1;
        while (j >= 0 && list[j].id > key.id) {
          list[j + 1] = list[j];
          j--;
        }
        list[j + 1] = key;
      }
      return list;
    }

    getAvailableDoctorsOrdered() {
      return this.availableDoctors.toOrderedList();
    }

    getAttendances(statusFilter = null) {
      const list = this.attendancesById.values();
      const filtered = [];
      for (let i = 0; i < list.length; i++) {
        if (!statusFilter || list[i].status === statusFilter) {
          filtered.push(list[i]);
        }
      }
      // Mais recentes primeiro (insertion sort próprio)
      for (let i = 1; i < filtered.length; i++) {
        const key = filtered[i];
        let j = i - 1;
        while (j >= 0 && filtered[j].id < key.id) {
          filtered[j + 1] = filtered[j];
          j--;
        }
        filtered[j + 1] = key;
      }
      return filtered;
    }

    explainNextPatient() {
      const ordered = this.getPriorityQueue();
      if (ordered.length === 0) {
        return 'A fila prioritária está vazia no momento.';
      }
      const first = ordered[0];
      if (ordered.length === 1) {
        return `${first.name} (#${first.id}) é o único paciente aguardando — Risco ${first.risk} (${RISK_LEVELS[first.risk].label}), chegada às ${first.arrivalTime}.`;
      }
      const second = ordered[1];
      if (first.risk < second.risk) {
        return `${first.name} (#${first.id}) lidera por maior gravidade clínica: Risco ${first.risk} (${RISK_LEVELS[first.risk].label}) prevalece sobre Risco ${second.risk} de ${second.name}.`;
      }
      if (first.arrivalMinutes < second.arrivalMinutes) {
        return `${first.name} (#${first.id}) empata em Risco ${first.risk} com ${second.name}, mas lidera pelo 2º critério: chegada mais antiga (${first.arrivalTime} vs. ${second.arrivalTime}).`;
      }
      return `${first.name} (#${first.id}) empata em Risco ${first.risk} e horário (${first.arrivalTime}) com ${second.name}, vencendo pelo 3º critério determinístico: menor ID (#${first.id} < #${second.id}).`;
    }

    explainNextDoctor() {
      const ordered = this.getAvailableDoctorsOrdered();
      if (ordered.length === 0) {
        return 'Nenhum médico disponível na escala no momento.';
      }
      const first = ordered[0];
      if (ordered.length === 1) {
        return `${first.name} (#${first.id}) é o único médico disponível (${first.completedCount} concluídas).`;
      }
      const second = ordered[1];
      if (first.completedCount < second.completedCount) {
        return `${first.name} lidera a escala por menor carga: ${first.completedCount} consulta(s) concluída(s) contra ${second.completedCount} de ${second.name}.`;
      }
      if (first.lastAssignedOrder < second.lastAssignedOrder) {
        const label = first.lastAssignedOrder === -1 ? 'nunca recebeu paciente' : `atribuição #${first.lastAssignedOrder}`;
        return `${first.name} empata com ${second.name} em ${first.completedCount} concluída(s), mas vence pelo 2º critério: há mais tempo sem atribuição (${label}).`;
      }
      return `${first.name} empata em carga e última atribuição com ${second.name}, vencendo pelo 3º critério: menor ID (#${first.id} < #${second.id}).`;
    }

    getStats() {
      const patients = this.patientsById.values();
      const doctors = this.doctorsById.values();
      const stats = {
        totalPatients: patients.length,
        waiting: 0,
        inCare: 0,
        completed: 0,
        canceled: 0,
        riskCounts: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
        totalDoctors: doctors.length,
        doctorsAvailable: 0,
        doctorsBusy: 0,
        doctorsUnavailable: 0
      };

      for (let i = 0; i < patients.length; i++) {
        const p = patients[i];
        stats.riskCounts[p.risk]++;
        if (p.status === 'Aguardando') stats.waiting++;
        else if (p.status === 'Em atendimento') stats.inCare++;
        else if (p.status === 'Concluído') stats.completed++;
        else if (p.status === 'Cancelado') stats.canceled++;
      }

      for (let i = 0; i < doctors.length; i++) {
        const d = doctors[i];
        if (d.status === 'Disponível') stats.doctorsAvailable++;
        else if (d.status === 'Em atendimento') stats.doctorsBusy++;
        else if (d.status === 'Indisponível') stats.doctorsUnavailable++;
      }

      return stats;
    }

    verifyInvariants() {
      const checks = [];
      const patients = this.patientsById.values();
      const doctors = this.doctorsById.values();
      const activeAtts = this.getAttendances('Em atendimento');

      // 1. AVL sincronizada e balanceada
      checks.push({
        name: 'Árvore AVL balanceada e com contagem exata de pacientes',
        ok: this.chronologicalTree.isBalanced() && this.chronologicalTree.size === this.patientsById.size
      });

      // 2. Propriedades de Min-Heap de pacientes e médicos
      checks.push({
        name: 'Integridade do PatientMinHeap (propriedade de heap + índice sem duplicação)',
        ok: this.waitingQueue.verifyHeapProperty()
      });
      checks.push({
        name: 'Integridade do DoctorMinHeap (propriedade de heap + índice sem duplicação)',
        ok: this.availableDoctors.verifyHeapProperty()
      });

      // 3. Apenas pacientes "Aguardando" estão no PatientMinHeap
      let waitingMatch = true;
      let waitingCount = 0;
      for (let i = 0; i < patients.length; i++) {
        const p = patients[i];
        const inHeap = this.waitingQueue.contains(p.id);
        if (p.status === 'Aguardando') {
          waitingCount++;
          if (!inHeap) waitingMatch = false;
        } else if (inHeap) {
          waitingMatch = false;
        }
      }
      checks.push({
        name: 'Correspondência 1:1 entre pacientes Aguardando e PatientMinHeap',
        ok: waitingMatch && waitingCount === this.waitingQueue.size()
      });

      // 4. Apenas médicos "Disponível" estão no DoctorMinHeap
      let docMatch = true;
      let availCount = 0;
      for (let i = 0; i < doctors.length; i++) {
        const d = doctors[i];
        const inHeap = this.availableDoctors.contains(d.id);
        if (d.status === 'Disponível') {
          availCount++;
          if (!inHeap) docMatch = false;
        } else if (inHeap) {
          docMatch = false;
        }
      }
      checks.push({
        name: 'Correspondência 1:1 entre médicos Disponíveis e DoctorMinHeap',
        ok: docMatch && availCount === this.availableDoctors.size()
      });

      // 5. Vínculo exclusivo de atendimentos ativos
      let activeOk = true;
      const seenDoctors = new global.GarridStructures.CustomHashTable(11);
      const seenPatients = new global.GarridStructures.CustomHashTable(11);
      for (let i = 0; i < activeAtts.length; i++) {
        const a = activeAtts[i];
        const p = this.patientsById.get(a.patientId);
        const d = this.doctorsById.get(a.doctorId);
        if (!p || !d || p.status !== 'Em atendimento' || d.status !== 'Em atendimento') activeOk = false;
        if (seenDoctors.has(a.doctorId) || seenPatients.has(a.patientId)) activeOk = false;
        seenDoctors.set(a.doctorId, true);
        seenPatients.set(a.patientId, true);
      }
      checks.push({
        name: 'Exclusividade de atendimentos ativos (nenhum médico ou paciente duplicado)',
        ok: activeOk
      });

      let allOk = true;
      for (let i = 0; i < checks.length; i++) {
        if (!checks[i].ok) allOk = false;
      }
      return { ok: allOk, checks };
    }

    /* ========================================================================
     * CENÁRIO INICIAL ACADÊMICO FICTÍCIO (16 PACIENTES + 6 MÉDICOS)
     * ======================================================================== */
    resetEmpty() {
      this._initStructures();
      this._log('SYSTEM_RESET', 'Sistema zerado para operações livres e avaliação técnica.');
      this._notify('RESET', null);
    }

    seedInitialScenario() {
      this._suppressBroadcast = true;
      this._initStructures();

      // 6 médicos clínicos fictícios
      const d1 = this.registerDoctor({ name: 'Dra. Camila Nogueira', license: 'CRM-RJ 52-910421', status: 'Disponível' }).doctor;
      const d2 = this.registerDoctor({ name: 'Dr. Henrique Bastos', license: 'CRM-RJ 52-884120', status: 'Disponível' }).doctor;
      const d3 = this.registerDoctor({ name: 'Dra. Beatriz Monteiro', license: 'CRM-RJ 52-941087', status: 'Disponível' }).doctor;
      const d4 = this.registerDoctor({ name: 'Dr. Rafael Azevedo', license: 'CRM-RJ 52-802315', status: 'Disponível' }).doctor;
      const d5 = this.registerDoctor({ name: 'Dra. Juliana Peixoto', license: 'CRM-RJ 52-955612', status: 'Disponível' }).doctor;
      this.registerDoctor({ name: 'Dr. Eduardo Lacerda', license: 'CRM-RJ 52-774903', status: 'Indisponível' });

      // 16 pacientes fictícios inseridos propositalmente FORA de ordem cronológica,
      // com todos os 5 níveis de risco, empates de risco e empates exatos de horário
      const initialPatients = [
        { name: 'Arthur Mendonça', arrivalTime: '08:40', risk: 1 }, // #101 - será concluído
        { name: 'Helena Vasconcelos', arrivalTime: '08:15', risk: 2 }, // #102 - será concluído
        { name: 'Bruno Cavalcanti', arrivalTime: '08:22', risk: 3 }, // #103 - será concluído
        { name: 'Clara Siqueira', arrivalTime: '08:10', risk: 1 }, // #104 - ficará em atendimento
        { name: 'Diego Tavares', arrivalTime: '08:30', risk: 2 }, // #105 - ficará em atendimento
        { name: 'Fernanda Rezende', arrivalTime: '09:12', risk: 4 }, // #106 - será cancelado
        { name: 'Gabriel Pacheco', arrivalTime: '08:05', risk: 5 }, // #107 - será cancelado
        // Fila ativa com empates estratégicos:
        { name: 'Isabela Ferraz', arrivalTime: '09:05', risk: 1 }, // #108 - Risco 1, empate 09:05
        { name: 'Lucas Alencar', arrivalTime: '09:05', risk: 1 }, // #109 - Risco 1, empate 09:05 (desempate por ID)
        { name: 'Mariana Queiroz', arrivalTime: '08:48', risk: 2 }, // #110 - Risco 2, mais cedo
        { name: 'Nicolas Duarte', arrivalTime: '09:18', risk: 2 }, // #111 - Risco 2, mais tarde
        { name: 'Olívia Barreto', arrivalTime: '08:25', risk: 3 }, // #112 - Risco 3, fora de ordem
        { name: 'Pedro Henrique Lima', arrivalTime: '08:25', risk: 3 }, // #113 - Risco 3, empate de horário
        { name: 'Rafaela Coutinho', arrivalTime: '09:30', risk: 4 }, // #114 - Risco 4
        { name: 'Samuel Bittencourt', arrivalTime: '08:52', risk: 4 }, // #115 - Risco 4, fora de ordem
        { name: 'Tatiana Mourão', arrivalTime: '08:12', risk: 5 }  // #116 - Risco 5, chegou cedo mas baixa urgência
      ];

      // Cadastra primeiros 5 para executar histórico realista de concluídos e ativos
      for (let i = 0; i < 5; i++) {
        this.registerPatient(initialPatients[i]);
      }
      // 3 atendimentos concluídos (distribuindo carga inicial desigual e empates entre médicos)
      const c1 = this.callNextPatient('08:18'); // #104 -> Dra. Camila
      this.completeAttendance(c1.attendance.id, '08:36');
      const c2 = this.callNextPatient('08:42'); // #101 -> Dr. Henrique
      this.completeAttendance(c2.attendance.id, '08:58');
      const c3 = this.callNextPatient('08:45'); // #102 -> Dra. Beatriz
      this.completeAttendance(c3.attendance.id, '09:04');

      // Reinsere mais pacientes antes de iniciar 2 atendimentos simultâneos ativos
      for (let i = 5; i < initialPatients.length; i++) {
        this.registerPatient(initialPatients[i]);
      }

      // Cancela 2 pacientes (#106 e #107)
      this.cancelPatient(106);
      this.cancelPatient(107);

      // Inicia 2 atendimentos simultâneos ativos (Dr. Rafael e Dra. Juliana ficam Em atendimento)
      this.callNextPatient('09:08'); // Puxa #108 (Risco 1, 09:05) -> Dr. Rafael (0 concluídas, nunca atribuído)
      this.callNextPatient('09:10'); // Puxa #109 (Risco 1, 09:05) -> Dra. Juliana (0 concluídas, nunca atribuído)

      // Recadastra dois Risco 1 adicionais para que a fila ativa já exiba TODOS os 5 níveis de risco
      this.registerPatient({ name: 'Vinícius Nóbrega', arrivalTime: '09:14', risk: 1 }); // #117
      this.registerPatient({ name: 'Yasmin Carvalho', arrivalTime: '09:14', risk: 1 }); // #118

      this._log(
        'SEED_READY',
        'Cenário inicial fictício carregado com 18 pacientes (5 níveis de risco, empates de horário e 4 estados) e 6 médicos clínicos.'
      );
      this._suppressBroadcast = false;
      this._notify('SEED', null);
    }
  }

  global.SIGAEEngine = SIGAEEngine;
  global.GARRID_RISK_LEVELS = RISK_LEVELS;
})(typeof window !== 'undefined' ? window : globalThis);
