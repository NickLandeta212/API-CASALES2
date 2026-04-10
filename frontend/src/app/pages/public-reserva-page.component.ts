import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ApiService } from '../core/api.service';

const weekdayLabels = ['Lun', 'Mar', 'Mie', 'Jue', 'Vie', 'Sab', 'Dom'];

function formatDateValue(date: Date): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function normalizeMonthValue(date: Date): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  return `${yyyy}-${mm}`;
}

function buildMonthCalendar(monthValue: string, today: string, reservedSet: Set<string>) {
  const [yearText, monthText] = monthValue.split('-');
  const year = Number(yearText);
  const month = Number(monthText) - 1;
  const firstDay = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const leadingEmptyDays = (firstDay.getDay() + 6) % 7;
  const monthLabel = firstDay.toLocaleDateString('es-CO', { month: 'long', year: 'numeric' });
  const cells: any[] = [];

  for (let i = 0; i < leadingEmptyDays; i += 1) {
    cells.push({ key: `empty-${i}`, isEmpty: true });
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    const date = new Date(year, month, day);
    const value = formatDateValue(date);
    const isPast = value < today;

    cells.push({ key: value, value, day, disabled: isPast || reservedSet.has(value), isEmpty: false });
  }

  return { monthLabel, cells };
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('No se pudo leer el archivo'));
    reader.readAsDataURL(file);
  });
}

@Component({
  selector: 'app-public-reserva-page',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './public-reserva-page.component.html',
})
export class PublicReservaPageComponent implements OnInit, OnDestroy {
  loading = true;
  submitting = false;
  error = '';
  message = '';

  torres: any[] = [];
  departamentos: any[] = [];
  reservedDates: string[] = [];
  weekdayLabels = weekdayLabels;

  step = 1;
  token = '';
  proofFile: File | null = null;
  proofPreview = '';
  visibleMonth = '';

  form: any = {
    nombres: '',
    apellidos: '',
    documento: '',
    telefono: '',
    observaciones: '',
    torre_id: '',
    departamento_id: '',
    fecha: '',
  };

  constructor(
    private readonly route: ActivatedRoute,
    private readonly api: ApiService,
  ) {}

  get today(): string {
    return formatDateValue(new Date());
  }

  get reservedSet(): Set<string> {
    return new Set(this.reservedDates);
  }

  get filteredDepartments(): any[] {
    if (!this.form.torre_id) return [];
    return this.departamentos.filter((item) => String(item.torre_id) === String(this.form.torre_id));
  }

  get selectedTower(): any {
    return this.torres.find((item) => String(item.id) === String(this.form.torre_id));
  }

  get selectedDepartment(): any {
    return this.departamentos.find((item) => String(item.id) === String(this.form.departamento_id));
  }

  get calendar() {
    const month = this.visibleMonth || normalizeMonthValue(new Date(`${this.today}T00:00:00`));
    return buildMonthCalendar(month, this.today, this.reservedSet);
  }

  async ngOnInit(): Promise<void> {
    this.token = String(this.route.snapshot.paramMap.get('token') || '');
    this.visibleMonth = normalizeMonthValue(new Date(`${this.today}T00:00:00`));

    await this.loadContext();
  }

  ngOnDestroy(): void {
    if (this.proofPreview) {
      URL.revokeObjectURL(this.proofPreview);
    }
  }

  async loadContext(): Promise<void> {
    this.loading = true;
    this.error = '';

    try {
      const data: any = await firstValueFrom(this.api.get(`/reservas/public/${this.token}/context`));
      this.torres = data.torres || [];
      this.departamentos = data.departamentos || [];
      this.reservedDates = data.reserved_dates || [];
    } catch (requestError: any) {
      this.error = requestError?.error?.message || 'No se pudo cargar la reserva publica';
    } finally {
      this.loading = false;
    }
  }

  continueToCalendar(): void {
    this.error = '';

    if (!this.form.nombres.trim() || !this.form.apellidos.trim() || !this.form.documento.trim()) {
      this.error = 'Completa nombres, apellidos y documento para continuar';
      return;
    }

    if (!this.form.torre_id || !this.form.departamento_id) {
      this.error = 'Selecciona tu torre y departamento para continuar';
      return;
    }

    this.step = 2;
  }

  navigateMonth(direction: number): void {
    const [yearText, monthText] = this.visibleMonth.split('-');
    const date = new Date(Number(yearText), Number(monthText) - 1, 1);
    date.setMonth(date.getMonth() + direction);
    this.visibleMonth = normalizeMonthValue(date);
  }

  async submitReserva(): Promise<void> {
    this.error = '';
    this.message = '';

    if (!this.form.fecha) {
      this.error = 'Selecciona una fecha para continuar';
      return;
    }

    if (this.reservedSet.has(this.form.fecha)) {
      this.error = 'La fecha seleccionada ya no esta disponible, elige otra';
      return;
    }

    this.submitting = true;

    try {
      let comprobanteBase64 = '';

      if (this.proofFile) {
        comprobanteBase64 = await fileToDataUrl(this.proofFile);
      }

      const payload = {
        nombres: this.form.nombres.trim(),
        apellidos: this.form.apellidos.trim(),
        documento: this.form.documento.trim(),
        telefono: this.form.telefono.trim(),
        observaciones: this.form.observaciones.trim(),
        departamento_id: Number(this.form.departamento_id),
        fecha: this.form.fecha,
        comprobante_base64: comprobanteBase64,
      };

      const response: any = await firstValueFrom(this.api.post(`/reservas/public/${this.token}`, payload));
      this.message = response?.message || 'Reserva solicitada correctamente';

      this.step = 1;
      this.form.fecha = '';
      this.form.observaciones = '';
      this.proofFile = null;
      this.proofPreview = '';

      await this.loadContext();
    } catch (requestError: any) {
      this.error = requestError?.error?.message || 'No se pudo registrar la reserva';
    } finally {
      this.submitting = false;
    }
  }

  handleFileChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] || null;
    this.proofFile = file;

    if (!file) {
      this.proofPreview = '';
      return;
    }

    if (this.proofPreview) {
      URL.revokeObjectURL(this.proofPreview);
    }

    this.proofPreview = URL.createObjectURL(file);
  }
}
