import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../environments/environment';
import { App } from './app';

describe('Quotebook startup', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
  });

  afterEach(() => TestBed.inject(HttpTestingController).verify());

  for (const status of [204, 503]) {
    it(`clears the loading indicator after HTTP ${status}`, () => {
      const fixture = TestBed.createComponent(App);
      fixture.detectChanges();
      const page = fixture.nativeElement as HTMLElement;
      expect(page.querySelector('.brand')?.textContent).toContain('Quotebook');
      expect(page.querySelector('.spinner-border')).toBeTruthy();
      const probe = TestBed.inject(HttpTestingController).expectOne({
        method: 'GET', url: environment.apiUrl + '/health',
      });
      probe.flush(null, { status, statusText: status === 204 ? 'No Content' : 'Unavailable' });
      fixture.detectChanges();
      expect(page.querySelector('.spinner-border')).toBeNull();
    });
  }
});
