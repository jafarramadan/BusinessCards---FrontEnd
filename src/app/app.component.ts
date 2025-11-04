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
          this.createCard();
        }
      };
      reader.readAsDataURL(this.selectedPhotoFile);
    } else {
      this.createCard();
    }
  }
  private createCard(): void {
    this.cardService.createCard(this.newCard).subscribe({
      next: () => {
        this.loadCards();
        this.closeModal();
      },
      error: (err) => {
        if (err.status === 0) {
          setTimeout(() => {
            this.loadCards();
            this.closeModal();
            alert('Card might have been created. Please refresh if it does not appear.');
          }, 500);
        } else {
          let errorMessage = 'Error creating card. Please try again.';
          if (err.error) {
            if (typeof err.error === 'string') {
              errorMessage = err.error;
            } else if (err.error.message) {
              errorMessage = err.error.message;
            } else if (err.error.title) {
              errorMessage = err.error.title;
            }
          } else if (err.message) {
            errorMessage = err.message;
          }
          alert(`Error: ${errorMessage}`);
        }
      }
    });
  }
  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.selectedFile = input.files[0];
    }
  }
  uploadFile(): void {
    if (!this.selectedFile) {
      alert('Please select a file');
      return;
    }
    const fileExtension = this.selectedFile.name.split('.').pop()?.toLowerCase();
    if (fileExtension !== 'csv' && fileExtension !== 'xml') {
      alert('Please select a CSV or XML file');
      return;
    }
    this.cardService.uploadCardsFromFile(this.selectedFile).subscribe({
      next: () => {
        this.loadCards();
        this.closeUploadModal();
      },
      error: (err) => {
        if (err.status === 0 || !err.status) {
          alert('Network error: Could not connect to the server.');
        } else {
          let errorMessage = 'Error uploading file.';
          if (err.error) {
            if (typeof err.error === 'string') {
              errorMessage = err.error;
            } else if (err.error.message) {
              errorMessage = err.error.message;
            } else if (err.error.title) {
              errorMessage = err.error.title;
            }
          } else if (err.message) {
            errorMessage = err.message;
          }
          alert(`Error: ${errorMessage}`);
        }
      }
    });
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
