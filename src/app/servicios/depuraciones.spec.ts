import { TestBed } from '@angular/core/testing';

import { Depuraciones } from './depuraciones';

describe('Depuraciones', () => {
  let service: Depuraciones;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(Depuraciones);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
