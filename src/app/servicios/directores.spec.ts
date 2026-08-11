import { TestBed } from '@angular/core/testing';

import { Directores } from './directores';

describe('Directores', () => {
  let service: Directores;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(Directores);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
