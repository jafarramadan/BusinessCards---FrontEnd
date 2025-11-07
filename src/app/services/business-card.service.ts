import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map, catchError, of } from 'rxjs';
import { BusinessCard } from '../models/business-card.model';
import { CardFilterDto } from '../models/card-filter.model';
@Injectable({
  providedIn: 'root'
})
export class BusinessCardService {
  private apiUrl = 'https://localhost:7291/api/Card';
  constructor(private http: HttpClient) {}
  getAllCards(filter?: CardFilterDto): Observable<BusinessCard[]> {
    let params = new HttpParams();
    if (filter) {
      if (filter.name) params = params.set('Name', filter.name);
      if (filter.dob) params = params.set('Dob', filter.dob);
      if (filter.phone) params = params.set('Phone', filter.phone);
      if (filter.gender) params = params.set('Gender', filter.gender);
      if (filter.email) params = params.set('Email', filter.email);
    }
    return this.http.get<any>(this.apiUrl, { 
      params: params,
      observe: 'response' 
    }).pipe(
      map((httpResponse) => {
        const response = httpResponse.body;
        let cards: BusinessCard[] = [];
        if (Array.isArray(response)) {
          cards = response;
        } else if (response && typeof response === 'object') {
          const wrapperKeys = ['value', 'data', 'result', 'content', 'items', 'cards'];
          for (const key of wrapperKeys) {
            if (response[key] && Array.isArray(response[key])) {
              cards = response[key];
              break;
            }
          }
          if (cards.length === 0) {
            const values = Object.values(response);
            if (values.length > 0 && values.every(v => typeof v === 'object' && v !== null)) {
              cards = values as BusinessCard[];
            }
          }
        }
        if (cards.length > 0) {
          cards = cards.map((card: any) => ({
            id: card.id || card.Id,
            name: card.name || card.Name,
            gender: card.gender || card.Gender,
            dateOfBirth: card.dateOfBirth || card.DateOfBirth || card.dateOfBirth,
            email: card.email || card.Email,
            phone: card.phone || card.Phone,
            image: card.image || card.Image,
            address: card.address || card.Address,
            createdAt: card.createdAt || card.CreatedAt
          }));
        }
        return cards;
      }),
      catchError((error) => {
        return of([]);
      })
    );
  }
  createCard(card: BusinessCard): Observable<BusinessCard> {
    const formData = new FormData();
    formData.append('Mode', 'Manual');
    if (card.name) formData.append('Name', card.name);
    if (card.gender) formData.append('Gender', card.gender);
    if (card.dateOfBirth) {
      const date = new Date(card.dateOfBirth);
      if (!isNaN(date.getTime())) {
        formData.append('DateOfBirth', date.toISOString());
      }
    }
    if (card.email) formData.append('Email', card.email);
    if (card.phone) formData.append('Phone', card.phone);
    if (card.image) formData.append('Image', card.image);
    if (card.address) formData.append('Address', card.address);
    return this.http.post<BusinessCard>(this.apiUrl, formData);
  }
  deleteCard(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
  uploadCardsFromFile(file: File): Observable<any> {
    const formData = new FormData();
    formData.append('Mode', '1');
    formData.append('File', file, file.name);
    return this.http.post(this.apiUrl, formData, {
      reportProgress: false,
      observe: 'response'
    }).pipe(
      map((response) => response.body),
      catchError((error) => {
        let errorMessage = 'Error uploading file. Please try again.';
        if (error.error) {
          if (typeof error.error === 'string') {
            errorMessage = error.error;
          } else if (error.error.message) {
            errorMessage = error.error.message;
          } else if (error.error.title) {
            errorMessage = error.error.title;
          } else if (error.error.errors) {
            const errors = error.error.errors;
            const errorMessages = Object.keys(errors).map(key => 
              `${key}: ${Array.isArray(errors[key]) ? errors[key].join(', ') : errors[key]}`
            );
            errorMessage = errorMessages.join('; ');
          }
        } else if (error.message) {
          errorMessage = error.message;
        }
        const detailedError: any = new Error(errorMessage);
        detailedError.status = error.status;
        detailedError.originalError = error;
        throw detailedError;
      })
    );
  }
}
