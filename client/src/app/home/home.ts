import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { BookService, Book } from '../services/book.service';
import { describeHttpError } from '../services/http-error';
import { Citation, CitationService } from '../services/citations.service';

@Component({
  selector: 'app-home',
  imports: [RouterLink, FormsModule, DatePipe],
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class Home implements OnInit {
  private bookService = inject(BookService);

  books = signal<Book[]>([]);
  loading = signal(true);
  error = signal('');
  query = signal('');
  removingId = signal<number | null>(null);

  private citations = inject(CitationService);
  readonly quotes = signal<Citation[]>([]);
  readonly quoteIndex = signal(0);
  readonly quote = computed(() => this.quotes()[this.quoteIndex()]);
  readonly quoteError = signal(false);
  readonly grid = signal(true);
  readonly sort = signal('title');

  filtered = computed(() => {
    const q = this.query().trim().toLowerCase();
    const order = this.sort();
    return this.books().filter(
      (b) => b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q)
    ).sort((a, b) => {
      if (order === 'recent') return b.publishedDate.localeCompare(a.publishedDate);
      if (order === 'author') return a.author.localeCompare(b.author);
      return a.title.localeCompare(b.title);
    });
  });

  moveQuote(step: number) {
    const count = this.quotes().length;
    if (count) this.quoteIndex.update(i => (i + step + count) % count);
  }

  ngOnInit() {
    this.loadBooks();
    this.citations.getAll().subscribe({
      next: data => this.quotes.set(data),
      error: () => this.quoteError.set(true),
    });
  }

  loadBooks() {
    this.loading.set(true);
    this.error.set('');
    this.bookService.getAll().subscribe({
      next: (data) => {
        this.books.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(
          err.status === 401
            ? 'Your session has expired — please sign in again.'
            : describeHttpError(err, 'Failed to load books.')
        );
      },
    });
  }

  deleteBook(book: Book) {
    if (!confirm(`Delete "${book.title}"? This cannot be undone.`)) return;
    this.removingId.set(book.id);
    this.bookService.delete(book.id).subscribe({
      next: () => {
        // Let the fade-out animation finish before removing the row
        setTimeout(() => {
          this.books.update((list) => list.filter((b) => b.id !== book.id));
          this.removingId.set(null);
        }, 250);
      },
      error: () => {
        this.removingId.set(null);
        this.error.set('Failed to delete book.');
      },
    });
  }
}
