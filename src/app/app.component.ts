import { Component, OnInit, OnDestroy } from '@angular/core';
import {CommonModule} from '@angular/common';
import {FormsModule} from '@angular/forms';
import { BusinessCardService } from './services/business-card.service';
import { BusinessCard } from './models/business-card.model';
import { CardFilterDto } from './models/card-filter.model';
@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css']
})
export class AppComponent implements OnInit, OnDestroy {
  cards: BusinessCard[] = [];
  showModal = false;
  showDropdown = false;
  showTemplatesDropdown = false;
  showUploadModal = false;
  showCreatePreviewModal = false;
  showUploadPreviewModal = false;
  showDeleteModal = false;
  showFilterModal = false;
  selectedFile: File | null = null;
  cardToDelete: number | undefined;
  showExportDropdown: { [key: number]: boolean } = {};
  currentFilter: CardFilterDto = {};
  newCard: BusinessCard = {
    name: '',
    gender: '',
    dateOfBirth: '',
    email: '',
    phone: '',
    image: '',
    address: ''
  };
  selectedPhotoFile: File | null = null;
  photoPreview: string | null = null;
  formSubmitted = false;
  previewCard: BusinessCard | null = null;
  previewImportedCards: BusinessCard[] = [];
  createErrorMessage: string | null = null;
  uploadErrorMessage: string | null = null;
  private clickHandler?: (event: MouseEvent) => void;
  constructor(private cardService: BusinessCardService) {}
  ngOnInit(): void {
    this.loadCards();
    this.clickHandler = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (!target.closest('.create-button-group')) {
        this.showDropdown = false;
      }
      if (!target.closest('.templates-button-group')) {
        this.showTemplatesDropdown = false;
      }
      if (!target.closest('.export-button-group')) {
        this.showExportDropdown = {};
      }
    };
    document.addEventListener('click', this.clickHandler);
  }
  ngOnDestroy(): void {
    if (this.clickHandler) {
      document.removeEventListener('click', this.clickHandler);
    }
  }
  loadCards(): void {
    this.cardService.getAllCards(this.currentFilter).subscribe({
      next: (cards) => {
        this.cards = cards || [];
      },
      error: (err) => {
        this.cards = [];
        if (err.status === 0) {
          console.warn('Network error. Check backend connection and CORS configuration.');
        }
      }
    });
  }
  toggleDropdown(): void {
    this.showDropdown = !this.showDropdown;
  }
  toggleTemplatesDropdown(): void {
    this.showTemplatesDropdown = !this.showTemplatesDropdown;
  }
  openCreateModal(): void {
    this.showDropdown = false;
    this.showModal = true;
    this.resetForm();
  }
  openUploadModal(): void {
    this.showDropdown = false;
    this.showUploadModal = true;
  }
  closeModal(): void {
    this.showModal = false;
    this.resetForm();
  }
  closeUploadModal(): void {
    this.showUploadModal = false;
    this.selectedFile = null;
    this.uploadErrorMessage = null;
  }
  resetForm(): void {
    this.newCard = {
      name: '',
      gender: '',
      dateOfBirth: '',
      email: '',
      phone: '',
      image: '',
      address: ''
    };
    this.selectedPhotoFile = null;
    this.photoPreview = null;
    this.formSubmitted = false;
    this.createErrorMessage = null;
  }
  onPhotoSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.selectedPhotoFile = input.files[0];
      const reader = new FileReader();
      reader.onload = (e: ProgressEvent<FileReader>) => {
        if (e.target?.result) {
          this.photoPreview = e.target.result as string;
          this.newCard.image = this.photoPreview.split(',')[1] || this.photoPreview;
        }
      };
      reader.readAsDataURL(this.selectedPhotoFile);
    }
  }
  onSubmit(form: any): void {
    this.formSubmitted = true;
    this.handleCreateFlow(form, false);
  }
  createWithoutPreview(form: any): void {
    this.formSubmitted = true;
    this.handleCreateFlow(form, true);
  }
  private handleCreateFlow(form: any, bypassPreview: boolean): void {
    if (form.invalid) {
      Object.keys(form.controls).forEach(key => {
        form.controls[key].markAsTouched();
      });
      return;
    }
    if (!this.newCard.name?.trim() || !this.newCard.gender?.trim() || !this.newCard.dateOfBirth ||
        !this.newCard.email?.trim() || !this.newCard.phone?.trim()) {
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(this.newCard.email.trim())) {
      const emailControl = form.controls['email'];
      if (emailControl) {
        emailControl.setErrors({ 'pattern': true });
        emailControl.markAsTouched();
      }
      return;
    }
    if (this.selectedPhotoFile && !this.newCard.image) {
      const reader = new FileReader();
      reader.onload = (e: ProgressEvent<FileReader>) => {
        if (e.target?.result) {
          const base64 = e.target.result as string;
          this.newCard.image = base64.includes(',') ? base64.split(',')[1] : base64;
          this.completeCreateFlow(bypassPreview);
        }
      };
      reader.readAsDataURL(this.selectedPhotoFile);
    } else {
      this.completeCreateFlow(bypassPreview);
    }
  }
  private completeCreateFlow(bypassPreview: boolean): void {
    if (bypassPreview) {
      this.createCard();
    } else {
      this.openCreatePreview();
    }
  }
  private createCard(): void {
    this.cardService.createCard(this.newCard).subscribe({
      next: () => {
        this.loadCards();
        this.closeModal();
        this.closeCreatePreviewModal();
        this.createErrorMessage = null;
      },
      error: (err) => {
        let errorMessage = 'Error creating card. Please try again.';
        if (err.status === 0) {
          errorMessage = 'Network error: Could not connect to the server. The card may not have been saved.';
        } else if (err.error) {
          if (typeof err.error === 'string') {
            errorMessage = err.error;
          } else if (err.error.message) {
            errorMessage = err.error.message;
          } else if (err.error.title) {
            errorMessage = err.error.title;
          } else if (err.error.errors) {
            const errors = err.error.errors;
            const errorMessages = Object.keys(errors).map(key =>
              `${key}: ${Array.isArray(errors[key]) ? errors[key].join(', ') : errors[key]}`
            );
            errorMessage = errorMessages.join('; ');
          }
        } else if (err.message) {
          errorMessage = err.message;
        }
        this.createErrorMessage = 'Error in create/import card(s).';
        console.error('Create card failed:', errorMessage, err);
      }
    });
  }
  openCreatePreview(): void {
    this.previewCard = { ...this.newCard };
    this.showCreatePreviewModal = true;
    this.createErrorMessage = null;
  }
  closeCreatePreviewModal(): void {
    this.showCreatePreviewModal = false;
    this.previewCard = null;
    this.createErrorMessage = null;
  }
  confirmCreateFromPreview(): void {
    this.createErrorMessage = null;
    this.createCard();
  }
  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.selectedFile = input.files[0];
      this.uploadErrorMessage = null;
    }
  }
  previewUpload(): void {
    if (!this.selectedFile) {
      this.uploadErrorMessage = 'Please select a file to preview.';
      return;
    }
    const fileExtension = this.selectedFile.name.split('.').pop()?.toLowerCase();
    if (fileExtension !== 'csv' && fileExtension !== 'xml') {
      this.uploadErrorMessage = 'Please select a CSV or XML file.';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = reader.result as string;
        if (fileExtension === 'csv') {
          this.previewImportedCards = this.parseCSV(text);
        } else {
          this.previewImportedCards = this.parseXML(text);
        }
        if (!this.previewImportedCards || this.previewImportedCards.length === 0) {
          this.uploadErrorMessage = 'No valid records found in the file.';
          return;
        }
        this.showUploadPreviewModal = true;
        this.uploadErrorMessage = null;
      } catch (e) {
        this.uploadErrorMessage = 'Failed to parse the selected file.';
      }
    };
    reader.readAsText(this.selectedFile);
  }
  uploadFile(): void {
    this.uploadErrorMessage = null;
    if (!this.selectedFile) {
      this.uploadErrorMessage = 'Please select a file to upload.';
      return;
    }
    const fileExtension = this.selectedFile.name.split('.').pop()?.toLowerCase();
    if (fileExtension !== 'csv' && fileExtension !== 'xml') {
      this.uploadErrorMessage = 'Please select a CSV or XML file.';
      return;
    }
    this.cardService.uploadCardsFromFile(this.selectedFile).subscribe({
      next: () => {
        this.loadCards();
        this.closeUploadModal();
        this.closeUploadPreviewModal();
        this.uploadErrorMessage = null;
      },
      error: (err) => {
        let errorMessage = 'Error uploading file.';
        if (err.status === 0 || !err.status) {
          errorMessage = 'Network error: Could not connect to the server.';
        } else if (err.error) {
          if (typeof err.error === 'string') {
            errorMessage = err.error;
          } else if (err.error.message) {
            errorMessage = err.error.message;
          } else if (err.error.title) {
            errorMessage = err.error.title;
          } else if (err.error.errors) {
            const errors = err.error.errors;
            const errorMessages = Object.keys(errors).map(key =>
              `${key}: ${Array.isArray(errors[key]) ? errors[key].join(', ') : errors[key]}`
            );
            errorMessage = errorMessages.join('; ');
          }
        } else if (err.message) {
          errorMessage = err.message;
        }
        this.uploadErrorMessage = 'Error in create/import card(s).';
        console.error('Upload cards failed:', errorMessage, err);
      }
    });
  }
  closeUploadPreviewModal(): void {
    this.showUploadPreviewModal = false;
    this.previewImportedCards = [];
    this.uploadErrorMessage = null;
  }
  private normalizeHeader(header: string): string {
    return header.trim().toLowerCase();
  }
  private parseCSV(content: string): BusinessCard[] {
    const lines = content.split(/\r?\n/).filter(l => l.trim().length > 0);
    if (lines.length === 0) return [];
    const rawHeaders = lines[0].split(',').map(h => h.replace(/^\"|\"$/g, ''));
    const headerMap: { [key: string]: number } = {};
    rawHeaders.forEach((h, idx) => headerMap[this.normalizeHeader(h)] = idx);
    const read = (row: string[]): string => (value => value ? value.replace(/^\"|\"$/g, '').trim() : '')(row as unknown as string);
    const cards: BusinessCard[] = [];
    for (let i = 1; i < lines.length; i++) {
      const row = this.splitCsvLine(lines[i]);
      const get = (key: string) => {
        const idx = headerMap[this.normalizeHeader(key)] ?? headerMap[key.toLowerCase()];
        return idx !== undefined && row[idx] !== undefined ? row[idx].replace(/^\"|\"$/g, '').trim() : '';
      };
      const card: BusinessCard = {
        name: get('name') || get('Name'),
        gender: get('gender') || get('Gender'),
        dateOfBirth: get('dateofbirth') || get('DateOfBirth') || get('dob'),
        email: get('email') || get('Email'),
        phone: get('phone') || get('Phone'),
        address: get('address') || get('Address'),
        image: get('image') || get('Image')
      } as BusinessCard;
      if (card.name || card.email || card.phone) {
        cards.push(card);
      }
    }
    return cards;
  }
  private splitCsvLine(line: string): string[] {
    const result: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (char === ',' && !inQuotes) {
        result.push(current);
        current = '';
      } else {
        current += char;
      }
    }
    result.push(current);
    return result;
  }
  private parseXML(content: string): BusinessCard[] {
    const parser = new DOMParser();
    const xml = parser.parseFromString(content, 'application/xml');
    const errorNode = xml.querySelector('parsererror');
    if (errorNode) return [];
    const nodes = Array.from(xml.querySelectorAll('businessCard, businesscard'));
    const cards: BusinessCard[] = nodes.map(node => {
      const get = (tag: string) => node.querySelector(tag)?.textContent?.trim() || '';
      return {
        name: get('name') || get('Name'),
        gender: get('gender') || get('Gender'),
        dateOfBirth: get('dateOfBirth') || get('DateOfBirth') || get('dob') || get('Dob'),
        email: get('email') || get('Email'),
        phone: get('phone') || get('Phone'),
        address: get('address') || get('Address'),
        image: get('image') || get('Image')
      } as BusinessCard;
    }).filter(c => c.name || c.email || c.phone);
    return cards;
  }
  deleteCard(id: number | undefined): void {
    if (!id) return;
    this.cardToDelete = id;
    this.showDeleteModal = true;
  }
  confirmDelete(): void {
    if (!this.cardToDelete) return;
    this.cardService.deleteCard(this.cardToDelete).subscribe({
      next: () => {
        this.loadCards();
        this.closeDeleteModal();
      },
      error: (err) => {
        alert(`Error: ${err.error?.message || err.message || 'Error deleting card.'}`);
        this.closeDeleteModal();
      }
    });
  }
  closeDeleteModal(): void {
    this.showDeleteModal = false;
    this.cardToDelete = undefined;
  }
  openFilterModal(): void {
    this.showFilterModal = true;
  }
  closeFilterModal(): void {
    this.showFilterModal = false;
  }
  applyFilters(): void {
    this.loadCards();
    this.closeFilterModal();
  }
  clearFilters(): void {
    this.currentFilter = {};
    this.loadCards();
    this.closeFilterModal();
  }
  hasActiveFilters(): boolean {
    return !!(this.currentFilter.name || this.currentFilter.dob || 
              this.currentFilter.phone || this.currentFilter.gender || 
              this.currentFilter.email);
  }
  toggleExportDropdown(cardId: number | undefined, event: Event): void {
    if (!cardId) return;
    event.stopPropagation();
    this.showExportDropdown[cardId] = !this.showExportDropdown[cardId];
  }
  exportCard(card: BusinessCard, format: 'csv' | 'xml', event?: Event): void {
    if (event) {
      event.stopPropagation();
    }
    this.showExportDropdown[card.id || 0] = false;
    if (format === 'csv') {
      this.exportToCSV(card);
    } else {
      this.exportToXML(card);
    }
  }
  exportToCSV(card: BusinessCard): void {
    const headers = ['Name', 'Gender', 'DateOfBirth', 'Email', 'Phone', 'Address', 'Image'];
    const values = [
      card.name || '',
      card.gender || '',
      card.dateOfBirth || '',
      card.email || '',
      card.phone || '',
      card.address || '',
      card.image || ''
    ];
    const escapeCsvValue = (value: string): string => {
      const escaped = String(value)
        .replace(/"/g, '""')
        .replace(/\r\n/g, ' ')
        .replace(/\n/g, ' ')
        .replace(/\r/g, ' ');
      return `"${escaped}"`;
    };
    const csvContent = [
      headers.map(h => escapeCsvValue(h)).join(','),
      values.map(v => escapeCsvValue(v)).join(',')
    ].join('\n');
    const fileName = `${(card.name || 'card').replace(/\s+/g, '_')}.csv`;
    this.downloadFile(csvContent, fileName, 'text/csv');
  }
  exportToXML(card: BusinessCard): void {
    const xmlContent = `<?xml version="1.0" encoding="UTF-8"?>
<businessCard>
  <name>${this.escapeXml(card.name || '')}</name>
  <gender>${this.escapeXml(card.gender || '')}</gender>
  <dateOfBirth>${this.escapeXml(card.dateOfBirth || '')}</dateOfBirth>
  <email>${this.escapeXml(card.email || '')}</email>
  <phone>${this.escapeXml(card.phone || '')}</phone>
  <address>${this.escapeXml(card.address || '')}</address>
  <image>${this.escapeXml(card.image || '')}</image>
</businessCard>`;
    const fileName = `${(card.name || 'card').replace(/\s+/g, '_')}.xml`;
    this.downloadFile(xmlContent, fileName, 'application/xml');
  }
  getPhotoUrl(card: BusinessCard): string | null {
    if (!card.image) return null;
    if (card.image.startsWith('data:')) {
      return card.image;
    }
    return `data:image/jpeg;base64,${card.image}`;
  }
  formatDate(dateString: string | undefined): string {
    if (!dateString) return '';
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return dateString;
      return date.toLocaleDateString('en-GB', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
      });
    } catch {
      return dateString;
    }
  }
  escapeXml(text: string): string {
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }
  downloadFile(content: string, filename: string, mimeType: string): void {
    const blob = new Blob([content], { type: mimeType });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  }
  downloadTemplate(format: 'csv' | 'xml'): void {
    this.showTemplatesDropdown = false;
    if (format === 'csv') {
      this.downloadCSVTemplate();
    } else {
      this.downloadXMLTemplate();
    }
  }
  private downloadCSVTemplate(): void {
    const headers = ['Name', 'Gender', 'DateOfBirth', 'Email', 'Phone', 'Address', 'Image'];
    const sampleRow = [
      'John Doe',
      'Male',
      '1990-01-15',
      'john.doe@example.com',
      '+1234567890',
      '123 Main St, City, Country',
      ''
    ];
    const csvContent = [
      headers.map(h => `"${h}"`).join(','),
      sampleRow.map(v => `"${v}"`).join(',')
    ].join('\n');
    this.downloadFile(csvContent, 'business_card_template.csv', 'text/csv');
  }
  private downloadXMLTemplate(): void {
    const xmlContent = `<?xml version="1.0" encoding="UTF-8"?>
<businessCards>
  <businessCard>
    <name>John Doe</name>
    <gender>Male</gender>
    <dateOfBirth>1990-01-15</dateOfBirth>
    <email>john.doe@example.com</email>
    <phone>+1234567890</phone>
    <address>123 Main St, City, Country</address>
    <image></image>
  </businessCard>
</businessCards>`;
    this.downloadFile(xmlContent, 'business_card_template.xml', 'application/xml');
  }
  isValidEmail(email: string | undefined): boolean {
    if (!email || !email.trim()) {
      return false;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email.trim());
  }
}
