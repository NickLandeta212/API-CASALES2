import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import * as QRCode from 'qrcode';
import { resolvePublicAppBaseUrl } from '../core/api-base';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';

function parseDepartmentCode(value: unknown): { codigo_tipo: string; codigo_numero: string } {
  const match = String(value ?? '').match(/^T?(\d+)(D|PB|SS)(.+)$/i);

  if (match) {
    return {
      codigo_tipo: match[2].toUpperCase(),
      codigo_numero: match[3],
    };
  }

  return {
    codigo_tipo: 'D',
    codigo_numero: String(value ?? ''),
  };
}

function normalizeLegacySpecialDNumber(torreNumero: unknown, codigoTipo: string, codigoNumero: string): string {
  if (!/^[0-9]{1,3}$/.test(String(codigoNumero))) {
    return codigoNumero;
  }

  const raw = Number(codigoNumero);

  if (codigoTipo === 'PB') {
    return String(raw).padStart(3, '0');
  }

  if (codigoTipo === 'SS') {
    const tower = Number(torreNumero);

    if (tower >= 1 && tower <= 4 && raw >= 1 && raw <= 4) {
      const floor = Math.floor((raw - 1) / 2) + 1;
      const unit = ((raw - 1) % 2) + 1;
      return `${floor}0${unit}`;
    }

    return String(raw).padStart(3, '0');
  }

  const tower = Number(torreNumero);
  if (tower < 1 || tower > 4 || codigoTipo !== 'D') {
    return codigoNumero;
  }

  if (!/^[0-9]{1,2}$/.test(codigoNumero)) {
    return codigoNumero;
  }

  if (raw < 1 || raw > 56) {
    return codigoNumero;
  }

  const floor = Math.floor((raw - 1) / 8) + 1;
  const unit = ((raw - 1) % 8) + 1;
  return `${floor}${String(unit).padStart(2, '0')}`;
}

function getDepartmentDisplayNumber(rawCode: unknown, torreNumero: unknown): string {
  const parsed = parseDepartmentCode(rawCode);
  return normalizeLegacySpecialDNumber(torreNumero, parsed.codigo_tipo, parsed.codigo_numero);
}

function splitReservaObservaciones(value: unknown): { cleanedText: string; comprobantePath: string } {
  const raw = String(value ?? '').trim();
  if (!raw) {
    return { cleanedText: '', comprobantePath: '' };
  }

  const segments = raw.split('|').map((segment) => segment.trim()).filter(Boolean);
  const comprobanteSegment = segments.find((segment) => segment.toLowerCase().startsWith('comprobante:'));
  const comprobantePath = comprobanteSegment ? comprobanteSegment.slice('Comprobante:'.length).trim() : '';
  const cleanedText = segments.filter((segment) => !segment.toLowerCase().startsWith('comprobante:')).join(' | ');

  return { cleanedText, comprobantePath };
}

interface FieldConfig {
  name: string;
  label: string;
  type: 'text' | 'number' | 'date' | 'password' | 'select';
  optional?: boolean;
  optionalOnEdit?: boolean;
  optionsKey?: 'torres' | 'departamentos' | 'usuarios';
  optionLabel?: (item: any) => string;
  optionValue?: string;
  options?: Array<{ value: string; label: string }>;
}

interface ResourceConfig {
  title: string;
  endpoint: string;
  allowedRoles: string[];
  writeRoles: string[];
  dependencies?: Array<'torres' | 'departamentos' | 'usuarios'>;
  getEmptyForm: () => any;
  columns: Array<{ key: string; label: string }>;
  fields: FieldConfig[];
  buildPayload: (form: any, isEdit: boolean) => any;
}

const configMap: Record<string, ResourceConfig> = {
  torres: {
    title: 'Torres',
    endpoint: '/torres',
    allowedRoles: ['admin_general', 'admin_conjunto'],
    writeRoles: ['admin_general', 'admin_conjunto'],
    getEmptyForm: () => ({ numero: '', total_departamentos: '' }),
    columns: [
      { key: 'numero', label: 'Numero' },
      { key: 'total_departamentos', label: 'Departamentos' },
    ],
    fields: [
      { name: 'numero', label: 'Numero', type: 'number' },
      { name: 'total_departamentos', label: 'Total departamentos', type: 'number' },
    ],
    buildPayload: (form) => ({ numero: Number(form.numero), total_departamentos: Number(form.total_departamentos) }),
  },
  departamentos: {
    title: 'Departamentos',
    endpoint: '/departamentos',
    allowedRoles: ['admin_general', 'admin_conjunto', 'condomino'],
    writeRoles: ['admin_general'],
    dependencies: ['torres'],
    getEmptyForm: () => ({ torre_id: '', codigo_tipo: 'D', codigo_numero: '' }),
    columns: [
      { key: 'torre_numero', label: 'Torre' },
      { key: 'codigo_tipo', label: 'Tipo codigo' },
      { key: 'numero', label: 'Numero de departamento' },
    ],
    fields: [
      { name: 'torre_id', label: 'Torre', type: 'select', optionsKey: 'torres', optionLabel: (item) => `Torre ${item.numero}`, optionValue: 'id' },
      {
        name: 'codigo_tipo',
        label: 'Tipo de codigo',
        type: 'select',
        options: [
          { value: 'D', label: 'D' },
          { value: 'PB', label: 'PB' },
          { value: 'SS', label: 'SS' },
        ],
      },
      { name: 'codigo_numero', label: 'Numero de departamento', type: 'text' },
    ],
    buildPayload: (form) => ({
      torre_id: Number(form.torre_id),
      codigo_tipo: form.codigo_tipo,
      codigo_numero: String(form.codigo_numero || '').trim(),
    }),
  },
  personas: {
    title: 'Personas',
    endpoint: '/personas',
    allowedRoles: ['admin_general', 'admin_conjunto', 'condomino'],
    writeRoles: ['admin_general', 'admin_conjunto', 'condomino'],
    dependencies: ['torres', 'departamentos'],
    getEmptyForm: () => ({ torre_id: '', departamento_id: '', nombres: '', apellidos: '', documento: '', telefono: '', tipo_ocupacion: 'dueno' }),
    columns: [
      { key: 'torre_numero', label: 'Torre' },
      { key: 'departamento_numero', label: 'Depto' },
      { key: 'nombres', label: 'Nombres' },
      { key: 'apellidos', label: 'Apellidos' },
      { key: 'documento', label: 'Documento' },
      { key: 'tipo_ocupacion', label: 'Tipo' },
    ],
    fields: [
      { name: 'torre_id', label: 'Torre', type: 'select', optionsKey: 'torres', optionLabel: (item) => `Torre ${item.numero}`, optionValue: 'id' },
      { name: 'departamento_id', label: 'Departamento', type: 'select', optionsKey: 'departamentos', optionLabel: (item) => `Torre ${item.torre_numero} - Dpto ${getDepartmentDisplayNumber(item.numero, item.torre_numero)}`, optionValue: 'id' },
      { name: 'nombres', label: 'Nombres', type: 'text' },
      { name: 'apellidos', label: 'Apellidos', type: 'text' },
      { name: 'documento', label: 'Documento', type: 'text' },
      { name: 'telefono', label: 'Telefono', type: 'text', optional: true },
      {
        name: 'tipo_ocupacion',
        label: 'Tipo',
        type: 'select',
        options: [
          { value: 'dueno', label: 'Dueno' },
          { value: 'arrendatario', label: 'Arrendatario' },
        ],
      },
    ],
    buildPayload: (form) => ({
      departamento_id: Number(form.departamento_id),
      nombres: form.nombres,
      apellidos: form.apellidos,
      documento: form.documento,
      telefono: form.telefono,
      tipo_ocupacion: form.tipo_ocupacion,
    }),
  },
  reservas: {
    title: 'Reservas',
    endpoint: '/reservas',
    allowedRoles: ['admin_general', 'admin_conjunto', 'condomino'],
    writeRoles: ['admin_general', 'admin_conjunto', 'condomino'],
    dependencies: ['departamentos'],
    getEmptyForm: () => ({ departamento_id: '', fecha: '', estado: 'disponible', observaciones: '' }),
    columns: [
      { key: 'fecha', label: 'Fecha' },
      { key: 'torre_numero', label: 'Torre' },
      { key: 'departamento_numero', label: 'Depto' },
      { key: 'estado', label: 'Estado' },
      { key: 'observaciones', label: 'Obs' },
      { key: 'comprobante', label: 'Comprobante' },
    ],
    fields: [
      { name: 'departamento_id', label: 'Departamento', type: 'select', optionsKey: 'departamentos', optionLabel: (item) => `Torre ${item.torre_numero} - Dpto ${getDepartmentDisplayNumber(item.numero, item.torre_numero)}`, optionValue: 'id' },
      { name: 'fecha', label: 'Fecha', type: 'date' },
      {
        name: 'estado',
        label: 'Estado',
        type: 'select',
        options: [
          { value: 'disponible', label: 'Disponible' },
          { value: 'en_proceso', label: 'En proceso' },
          { value: 'reservado', label: 'Reservado' },
        ],
      },
      { name: 'observaciones', label: 'Observaciones', type: 'text', optional: true },
    ],
    buildPayload: (form) => ({
      departamento_id: Number(form.departamento_id),
      fecha: form.fecha,
      estado: form.estado,
      observaciones: form.observaciones,
    }),
  },
  usuarios: {
    title: 'Usuarios',
    endpoint: '/usuarios',
    allowedRoles: ['admin_general'],
    writeRoles: ['admin_general'],
    getEmptyForm: () => ({ nombre: '', email: '', password: '', role: 'condomino' }),
    columns: [
      { key: 'nombre', label: 'Nombre' },
      { key: 'email', label: 'Usuario / apodo' },
      { key: 'role', label: 'Rol' },
    ],
    fields: [
      { name: 'nombre', label: 'Nombre', type: 'text' },
      { name: 'email', label: 'Usuario / apodo', type: 'text' },
      { name: 'password', label: 'Password', type: 'password', optionalOnEdit: true },
      {
        name: 'role',
        label: 'Rol',
        type: 'select',
        options: [
          { value: 'admin_general', label: 'admin_general' },
          { value: 'admin_conjunto', label: 'admin_conjunto' },
          { value: 'condomino', label: 'condomino' },
        ],
      },
    ],
    buildPayload: (form, isEdit) => ({
      nombre: form.nombre,
      email: form.email,
      role: form.role,
      ...(isEdit && !form.password ? {} : { password: form.password }),
    }),
  },
};

@Component({
  selector: 'app-resource-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './resource-page.component.html',
})
export class ResourcePageComponent implements OnInit {
  resource = '';
  config!: ResourceConfig;

  loading = true;
  error = '';
  message = '';
  query = '';
  editingId: number | null = null;

  items: any[] = [];
  form: any = {};
  deps: { torres: any[]; departamentos: any[]; usuarios: any[] } = { torres: [], departamentos: [], usuarios: [] };

  proofModalUrl = '';

  reservaQrLink = '';
  reservaQrImage = '';
  reservaQrLoading = false;
  reservaQrError = '';

  constructor(
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly api: ApiService,
    public readonly auth: AuthService,
  ) {}

  get canAccess(): boolean {
    return this.config.allowedRoles.includes(this.auth.currentUser?.role || '');
  }

  get isDepartamentosReadOnly(): boolean {
    return this.resource === 'departamentos';
  }

  get canManageRecords(): boolean {
    if (this.isDepartamentosReadOnly) return false;
    return this.config.writeRoles.includes(this.auth.currentUser?.role || '');
  }

  get canInspectDepartment(): boolean {
    return this.resource === 'departamentos';
  }

  get showActionsColumn(): boolean {
    return this.canManageRecords || this.canInspectDepartment;
  }

  get canManageReservaQr(): boolean {
    const role = this.auth.currentUser?.role || '';
    return this.resource === 'reservas' && ['admin_general', 'admin_conjunto'].includes(role);
  }

  get filteredItems(): any[] {
    const q = this.query.trim().toLowerCase();
    if (!q) return this.items;
    return this.items.filter((item) => JSON.stringify(item).toLowerCase().includes(q));
  }

  get filteredPersonaDepartments(): any[] {
    if (this.resource !== 'personas') return [];
    if (!this.form.torre_id) return [];

    const tower = this.deps.torres.find((t) => String(t.id) === String(this.form.torre_id));
    if (!tower) return [];

    return this.deps.departamentos.filter((department) => Number(department.torre_numero) === Number(tower.numero));
  }

  ngOnInit(): void {
    this.resource = String(this.route.snapshot.data['resource'] || '');
    this.config = configMap[this.resource];

    if (!this.config) {
      this.router.navigateByUrl('/');
      return;
    }

    if (!this.canAccess) {
      this.router.navigateByUrl('/');
      return;
    }

    this.form = this.config.getEmptyForm();
    this.loadAll();
  }

  async loadAll(): Promise<void> {
    this.loading = true;
    this.error = '';

    try {
      this.items = await firstValueFrom(this.api.get<any[]>(this.config.endpoint));

      const depKeys = this.config.dependencies || [];
      const nextDeps = { torres: [], departamentos: [], usuarios: [] } as any;

      if (depKeys.includes('torres')) {
        nextDeps.torres = await firstValueFrom(this.api.get<any[]>('/torres'));
      }

      if (depKeys.includes('departamentos')) {
        nextDeps.departamentos = await firstValueFrom(this.api.get<any[]>('/departamentos'));
      }

      if (depKeys.includes('usuarios')) {
        nextDeps.usuarios = await firstValueFrom(this.api.get<any[]>('/usuarios'));
      }

      this.deps = nextDeps;

      if (this.canManageReservaQr) {
        await this.handleGenerateReservaQr();
      }
    } catch (requestError: any) {
      this.error = requestError?.error?.message || 'No se pudo cargar el modulo';
    } finally {
      this.loading = false;
    }
  }

  getCellValue(item: any, columnKey: string): string {
    if (this.resource === 'departamentos' && columnKey === 'codigo_tipo') {
      return parseDepartmentCode(item.numero).codigo_tipo;
    }

    if (this.resource === 'departamentos' && columnKey === 'numero') {
      const parsed = parseDepartmentCode(item.numero);
      return normalizeLegacySpecialDNumber(item.torre_numero ?? item.torre_id, parsed.codigo_tipo, parsed.codigo_numero);
    }

    if ((this.resource === 'personas' || this.resource === 'reservas') && columnKey === 'departamento_numero') {
      return getDepartmentDisplayNumber(item.departamento_numero, item.torre_numero);
    }

    if (this.resource === 'reservas' && columnKey === 'observaciones') {
      return splitReservaObservaciones(item.observaciones).cleanedText || '-';
    }

    if (this.resource === 'reservas' && columnKey === 'comprobante') {
      const comprobantePath = splitReservaObservaciones(item.observaciones).comprobantePath;
      return comprobantePath ? this.api.buildAssetUrl(comprobantePath) : '';
    }

    return String(item[columnKey] ?? '');
  }

  startEdit(item: any): void {
    this.editingId = Number(item.id);

    switch (this.resource) {
      case 'torres':
        this.form = { numero: String(item.numero ?? ''), total_departamentos: String(item.total_departamentos ?? '') };
        break;
      case 'departamentos': {
        const parsed = parseDepartmentCode(item.numero);
        const towerMatch = this.deps.torres.find((torre: any) => String(torre.numero) === String(item.torre_numero ?? ''));
        const towerId = towerMatch?.id || String(item.torre_id ?? '');
        const normalizedNumber = normalizeLegacySpecialDNumber(item.torre_numero ?? item.torre_id, parsed.codigo_tipo, parsed.codigo_numero);
        this.form = { torre_id: String(towerId), codigo_tipo: parsed.codigo_tipo, codigo_numero: normalizedNumber };
        break;
      }
      case 'personas': {
        const selectedDepartment = this.deps.departamentos.find((department: any) => String(department.id) === String(item.departamento_id ?? ''));
        const selectedTower = this.deps.torres.find((tower: any) => Number(tower.numero) === Number(item.torre_numero ?? selectedDepartment?.torre_numero));
        this.form = {
          torre_id: selectedTower ? String(selectedTower.id) : '',
          departamento_id: String(item.departamento_id ?? ''),
          nombres: item.nombres ?? '',
          apellidos: item.apellidos ?? '',
          documento: item.documento ?? '',
          telefono: item.telefono ?? '',
          tipo_ocupacion: item.tipo_ocupacion ?? 'dueno',
        };
        break;
      }
      case 'reservas':
        this.form = {
          departamento_id: String(item.departamento_id ?? ''),
          fecha: item.fecha ?? '',
          estado: item.estado ?? 'disponible',
          observaciones: item.observaciones ?? '',
        };
        break;
      case 'usuarios':
        this.form = { nombre: item.nombre ?? '', email: item.email ?? '', password: '', role: item.role ?? 'condomino' };
        break;
      default:
        break;
    }
  }

  resetForm(): void {
    this.editingId = null;
    this.form = this.config.getEmptyForm();
    this.error = '';
    this.message = '';
  }

  async handleSubmit(): Promise<void> {
    this.error = '';
    this.message = '';

    try {
      if (this.resource === 'personas') {
        if (!this.form.torre_id) {
          this.error = 'Debes seleccionar una torre antes de elegir el departamento';
          return;
        }

        const selectedDepartment = this.deps.departamentos.find((department: any) => String(department.id) === String(this.form.departamento_id));
        const selectedTower = this.deps.torres.find((tower: any) => String(tower.id) === String(this.form.torre_id));

        if (!selectedDepartment || !selectedTower || Number(selectedDepartment.torre_numero) !== Number(selectedTower.numero)) {
          this.error = 'El departamento seleccionado no pertenece a la torre elegida';
          return;
        }
      }

      const payload = this.config.buildPayload(this.form, Boolean(this.editingId));

      if (this.editingId) {
        await firstValueFrom(this.api.put(`${this.config.endpoint}/${this.editingId}`, payload));
        this.message = `${this.config.title} actualizado`;
      } else {
        await firstValueFrom(this.api.post(this.config.endpoint, payload));
        this.message = `${this.config.title} creado`;
      }

      this.resetForm();
      this.items = await firstValueFrom(this.api.get<any[]>(this.config.endpoint));
    } catch (requestError: any) {
      this.error = requestError?.error?.message || 'No se pudo guardar';
    }
  }

  async handleDelete(id: number): Promise<void> {
    this.error = '';
    this.message = '';

    try {
      await firstValueFrom(this.api.delete(`${this.config.endpoint}/${id}`));
      this.message = `${this.config.title} eliminado`;
      this.items = await firstValueFrom(this.api.get<any[]>(this.config.endpoint));
      if (this.editingId === id) {
        this.resetForm();
      }
    } catch (requestError: any) {
      this.error = requestError?.error?.message || 'No se pudo eliminar';
    }
  }

  getOptions(field: FieldConfig): any[] {
    if (field.optionsKey) {
      if (this.resource === 'personas' && field.name === 'departamento_id') {
        return this.filteredPersonaDepartments;
      }
      return this.deps[field.optionsKey] || [];
    }

    return field.options || [];
  }

  updateField(fieldName: string, value: string): void {
    if (this.resource === 'personas' && fieldName === 'torre_id') {
      this.form.torre_id = value;
      this.form.departamento_id = '';
      return;
    }

    this.form[fieldName] = value;
  }

  hasProofUrl(item: any): boolean {
    if (this.resource !== 'reservas') return false;
    return Boolean(this.getCellValue(item, 'comprobante'));
  }

  async handleGenerateReservaQr(): Promise<void> {
    this.reservaQrError = '';
    this.reservaQrLoading = true;

    try {
      const response: any = await firstValueFrom(this.api.get('/reservas/public-token'));
      const publicBase = resolvePublicAppBaseUrl(this.api.baseUrl);
      const fallbackUrl = publicBase ? `${publicBase}/reservas-publicas/${response.token}` : '';
      const url = String(response.public_url || '').trim() || fallbackUrl;

      if (!url) {
        this.reservaQrError = 'No hay URL publica configurada para generar el QR.';
        return;
      }

      this.reservaQrImage = await QRCode.toDataURL(url, {
        errorCorrectionLevel: 'M',
        margin: 1,
        width: 260,
        color: {
          dark: '#173126',
          light: '#ffffff',
        },
      });
      this.reservaQrLink = url;
    } catch (requestError: any) {
      this.reservaQrError = requestError?.error?.message || 'No se pudo generar el QR general de reservas';
    } finally {
      this.reservaQrLoading = false;
    }
  }

  async copyQrLink(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.reservaQrLink);
      this.message = 'Enlace QR copiado al portapapeles';
    } catch {
      this.error = 'No se pudo copiar automaticamente. Copialo manualmente.';
    }
  }
}
