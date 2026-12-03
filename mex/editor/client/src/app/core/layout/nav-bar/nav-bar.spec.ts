import type { ComponentFixture } from "@angular/core/testing";
import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { RouterTestingHarness } from "@angular/router/testing";

import { routes } from "../../../app.routes";
import { FastTrackActivity } from "../../../features/fast-track/activity/fast-track-activity";
import { FastTrackResource } from "../../../features/fast-track/resource/fast-track-resource";
import { StartPage } from "../../../features/start-page/start-page";
import { NavBar } from "./nav-bar";

describe("NavBarComponent", () => {
  let component: NavBar;
  let fixture: ComponentFixture<NavBar>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [NavBar],
      providers: [provideRouter(routes)],
    }).compileComponents();

    fixture = TestBed.createComponent(NavBar);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it("should create", () => {
    expect(component).toBeTruthy();
  });

  it("should add active class to links", async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl("/create/resource", FastTrackResource);
    let activeLinks = fixture.nativeElement.querySelectorAll(".link.active");
    expect(activeLinks.length).toBe(1);

    await harness.navigateByUrl("/create/activity", FastTrackActivity);
    activeLinks = fixture.nativeElement.querySelectorAll(".link.active");
    expect(activeLinks.length).toBe(1);

    await harness.navigateByUrl("/", StartPage);
    activeLinks = fixture.nativeElement.querySelectorAll(".link.active");
    expect(activeLinks.length).toBe(0);
  });
});
