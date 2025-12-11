import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BrdOutputComponent } from './brd-output.component';

describe('BrdOutputComponent', () => {
  let component: BrdOutputComponent;
  let fixture: ComponentFixture<BrdOutputComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BrdOutputComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(BrdOutputComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
