import { TestBed } from '@angular/core/testing';

import { AnioLectivo } from './anio-lectivo';

describe('AnioLectivo', () => {
  let service: AnioLectivo;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(AnioLectivo);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
