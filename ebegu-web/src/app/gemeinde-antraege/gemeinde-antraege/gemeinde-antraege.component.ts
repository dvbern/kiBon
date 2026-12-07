/*
 * Copyright (C) 2021 DV Bern AG, Switzerland
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as
 * published by the Free Software Foundation, either version 3 of the
 * License, or (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU Affero General Public License for more details.
 *
 * You should have received a copy of the GNU Affero General Public License
 * along with this program.  If not, see <https://www.gnu.org/licenses/>.
 */
import {
    ChangeDetectionStrategy,
    ChangeDetectorRef,
    Component,
    OnInit,
    ViewChild,
    ViewEncapsulation,
    inject
} from '@angular/core';
import {FormBuilder, NgForm, Validators} from '@angular/forms';
import {MatDialog, MatDialogConfig} from '@angular/material/dialog';
import {ApplicationPropertyRsService} from '@utils/application-property-rs';
import {TranslateService} from '@ngx-translate/core';
import {StateService} from '@uirouter/core';
import moment from 'moment';
import {
    BehaviorSubject,
    combineLatest,
    firstValueFrom,
    from,
    NEVER,
    Observable,
    of
} from 'rxjs';
import {
    catchError,
    concatMap,
    filter,
    map,
    mergeMap,
    switchMap,
    tap
} from 'rxjs/operators';
import {AuthServiceRS} from '../../../authentication/service/AuthServiceRS.rest';
import {GemeindeRS} from '../../../legacy-gesuch/service/gemeindeRS.rest';
import {TSPagination} from '../../../models/dto/TSPagination';
import {TSPaginationResultDTO} from '../../../models/dto/TSPaginationResultDTO';
import {TSPublicAppConfig} from '../../../models/einstellung/TSPublicAppConfig';
import {TSGemeinde} from '../../../models/entity/TSGemeinde';
import {TSGesuchsperiode} from '../../../models/entity/TSGesuchsperiode';
import {TSGemeindeAntragTyp} from '../../../models/enums/TSGemeindeAntragTyp';
import {TSGemeindeStatus} from '../../../models/enums/TSGemeindeStatus';
import {TSLastenausgleichTagesschuleAngabenGemeindeStatus} from '../../../models/enums/TSLastenausgleichTagesschuleAngabenGemeindeStatus';
import {TSRole} from '../../../models/enums/TSRole';
import {TSGemeindeAntrag} from '../../../models/gemeindeantrag/TSGemeindeAntrag';
import {TSExceptionReport} from '../../../models/TSExceptionReport';
import {EbeguUtil} from '../../../utils/EbeguUtil';
import {TSRoleUtil} from '../../../utils/TSRoleUtil';
import {
    DvMultiSelectDialogItem,
    DvNgMultiSelectDialogComponent
} from '../../core/component/dv-ng-multi-select-dialog/dv-ng-multi-select-dialog.component';
import {DvNgRemoveDialogComponent} from '@app/shared/component/remove-dialog';
import {ErrorServiceX} from '../../core/errors/service/ErrorServiceX';
import {LogFactory} from '@utils/log';
import {DVAntragListColumns} from '../../core/new-antrag-list/new-antrag-list.types';
import {GesuchsperiodeRS} from '../../core/service/gesuchsperiodeRS.rest';
import {WizardStepXRS} from '../../core/service/wizardStepXRS.rest';
import {DVAntragListFilter} from '../../shared/interfaces/DVAntragListFilter';
import {DVAntragListItem} from '../../shared/interfaces/DVAntragListItem';
import {DVPaginationEvent} from '../../shared/interfaces/DVPaginationEvent';
import {GemeindeAntragService} from '../services/gemeinde-antrag.service';

const LOG = LogFactory.createLog('GemeindeAntraegeComponent');

@Component({
    selector: 'dv-gemeinde-antraege',
    templateUrl: './gemeinde-antraege.component.html',
    styleUrls: ['./gemeinde-antraege.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    standalone: false
})
export class GemeindeAntraegeComponent implements OnInit {
    private readonly gemeindeAntragService = inject(GemeindeAntragService);
    private readonly gesuchsperiodenService = inject(GesuchsperiodeRS);
    private readonly fb = inject(FormBuilder);
    private readonly $state = inject(StateService);
    private readonly errorService = inject(ErrorServiceX);
    private readonly translate = inject(TranslateService);
    private readonly cd = inject(ChangeDetectorRef);
    private readonly wizardStepXRS = inject(WizardStepXRS);
    private readonly gemeindeRS = inject(GemeindeRS);
    private readonly authService = inject(AuthServiceRS);
    private readonly applicationPropertyRS = inject(
        ApplicationPropertyRsService
    );
    private readonly dialog = inject(MatDialog);

    @ViewChild(NgForm) public form: NgForm;

    public hiddenDVTableColumns: DVAntragListColumns[] = [
        'fallNummer',
        'familienName',
        'kinder',
        'dokumenteHochgeladen',
        'angebote',
        'institutionen',
        'verantwortlicheTS',
        'verantwortlicheBG',
        'internePendenz',
        'eingangsdatumSTV'
    ];

    public antragList$: Observable<DVAntragListItem[]>;
    public gesuchsperioden: TSGesuchsperiode[];
    public gesuchsperiodenFiltered: TSGesuchsperiode[];
    public formGroup = this.fb.group({
        periode: ['', Validators.required],
        antragTyp: [<TSGemeindeAntragTyp | null>null, Validators.required],
        gemeinde: ['']
    });
    public totalItems = 0;
    public gemeinden: TSGemeinde[];

    public pagination: TSPagination = new TSPagination();
    private readonly paginationChangedSubj = new BehaviorSubject<TSPagination>(
        this.pagination
    );

    private readonly filterDebounceSubject: BehaviorSubject<DVAntragListFilter> =
        new BehaviorSubject<DVAntragListFilter>({});

    private readonly sortDebounceSubject: BehaviorSubject<{
        predicate?: string;
        reverse?: boolean;
    }> = new BehaviorSubject<{predicate?: string; reverse?: boolean}>({
        predicate: 'aenderungsdatum',
        reverse: true
    });
    public triedSending: boolean = false;
    public types: TSGemeindeAntragTyp[];
    public creatableTypes: TSGemeindeAntragTyp[];
    public latsDeletePossible$: Observable<boolean>;
    private gemeindenWithExistingLATS: TSGemeinde[];

    public ngOnInit(): void {
        this.loadAntragList();
        this.loadGemeindeList();
        if (this.authService.isOneOfRoles(TSRoleUtil.getMandantRoles())) {
            this.loadGemeindenWithPreexistingLatsList();
        }
        this.gesuchsperiodenService
            .getAllActiveGesuchsperioden()
            .then(result => {
                this.gesuchsperioden = result;
                // init filtered GS for Ferienbetreuungen
                this.updateGesuchsperioden();
                this.cd.markForCheck();
            });
        this.initAntragTypes();
        this.checkDeleteAllPossible$();
    }

    private loadAntragList(): void {
        this.antragList$ = combineLatest([
            this.filterDebounceSubject,
            this.sortDebounceSubject,
            this.paginationChangedSubj.asObservable()
        ]).pipe(
            switchMap(filterSortAndPag =>
                this.gemeindeAntragService
                    .getGemeindeAntraege(
                        filterSortAndPag[0],
                        filterSortAndPag[1],
                        filterSortAndPag[2].toPaginationDTO()
                    )
                    .pipe(
                        catchError(() =>
                            this.translate.get('DATA_RETRIEVAL_ERROR').pipe(
                                tap(msg =>
                                    this.errorService.addMesageAsError(msg)
                                ),
                                mergeMap(() =>
                                    of(
                                        new TSPaginationResultDTO<TSGemeindeAntrag>()
                                    )
                                )
                            )
                        )
                    )
            ),
            tap(dto => (this.totalItems = dto.totalResultSize)),
            map(dto =>
                dto.resultList.map(antrag => ({
                    antragId: antrag.id,
                    gemeinde: antrag.gemeinde.name,
                    status: antrag.statusString,
                    periodenString: antrag.gesuchsperiode.gesuchsperiodeString,
                    periode: antrag.gesuchsperiode,
                    antragTyp: antrag.gemeindeAntragTyp,
                    aenderungsdatum: antrag.timestampMutiert,
                    antragAbgeschlossen: antrag.antragAbgeschlossen,
                    verantwortlicherGemeindeantraege: antrag.verantworlicher,
                    gemeindeAntragFirstEinreichedatum:
                        EbeguUtil.isNullOrUndefined(antrag.einreichedatum)
                            ? ''
                            : antrag.einreichedatum.toLocaleDateString(
                                  'de-CH',
                                  {
                                      year: 'numeric',
                                      month: '2-digit',
                                      day: '2-digit'
                                  }
                              )
                }))
            )
        );
    }

    private loadGemeindeList(): void {
        this.gemeindeRS.getGemeindenForPrincipal$().subscribe(
            gemeinden => {
                this.gemeinden = gemeinden;
                // select gemeinde if only one is returned
                if (gemeinden.length === 1) {
                    this.formGroup.controls.gemeinde.setValue(gemeinden[0].id);
                }
                this.cd.markForCheck();
            },
            err => {
                const msg = this.translate.instant('ERR_GEMEINDEN_LADEN');
                this.errorService.clearAll();
                this.errorService.addMesageAsError(msg);
                LOG.error(err);
            }
        );
    }

    private loadGemeindenWithPreexistingLatsList(): void {
        this.gemeindeRS.getGemeindenWithPreExistingLATS().then(gemeinden => {
            this.gemeindenWithExistingLATS = gemeinden;
        });
    }

    public async createAllAntraege(): Promise<void> {
        if (!this.formGroup.valid) {
            this.triedSending = true;
            return;
        }

        const dialogConfig: MatDialogConfig = {
            data: {
                selectOptions: this.gemeinden.map(gemeinde => {
                    const selectOption: DvMultiSelectDialogItem = {
                        item: gemeinde,
                        selected: this.hasGemeindeAlreadyAntrag(gemeinde),
                        labelSelectFunction(): string {
                            return this.item.name;
                        }
                    };
                    return selectOption;
                })
            }
        };
        let gemeindeSelection: TSGemeinde[];

        if (
            this.formGroup.value.antragTyp ===
            TSGemeindeAntragTyp.LASTENAUSGLEICH_TAGESSCHULEN
        ) {
            gemeindeSelection = await firstValueFrom(
                this.dialog
                    .open(DvNgMultiSelectDialogComponent, dialogConfig)
                    .afterClosed()
            )
                .then((allGemeinden: DvMultiSelectDialogItem[]) =>
                    allGemeinden?.filter(selection => selection.selected)
                )
                .then(selectedGemeinden =>
                    selectedGemeinden?.map(
                        selection => selection.item as TSGemeinde
                    )
                );
        } else {
            gemeindeSelection = this.gemeinden.filter(
                gemeinde =>
                    gemeinde.angebotBG &&
                    gemeinde.status === TSGemeindeStatus.AKTIV
            );
        }
        if (
            EbeguUtil.isNullOrUndefined(gemeindeSelection) ||
            gemeindeSelection.length === 0
        ) {
            return;
        }
        this.errorService.clearAll();
        this.gemeindeAntragService
            .createAllAntrage(this.formGroup.getRawValue(), gemeindeSelection)
            .subscribe(
                result => {
                    this.loadAntragList();
                    this.loadGemeindenWithPreexistingLatsList();
                    this.cd.markForCheck();
                    this.errorService.addMesageAsInfo(
                        this.translate.instant('ANTRAEGE_ERSTELLT', {
                            amount: result.length
                        })
                    );
                },
                (err: TSExceptionReport[]) => {
                    this.handleCreateAntragErrors(err);
                }
            );
    }

    private hasGemeindeAlreadyAntrag(gemeinde: TSGemeinde): boolean {
        return EbeguUtil.isNotNullOrUndefined(
            this.gemeindenWithExistingLATS.find(
                gemeindeWithLats => gemeinde.id === gemeindeWithLats.id
            )
        );
    }

    public deleteAllLatsAntraege(): void {
        if (!this.formGroup.valid) {
            this.triedSending = true;
            return;
        }
        const selectedGesuchsperiode = this.gesuchsperioden.find(
            gesuchsperiode => gesuchsperiode.id === this.formGroup.value.periode
        );
        this.openRemoveDialog$(selectedGesuchsperiode.gesuchsperiodeString)
            .pipe(
                concatMap(answer => {
                    if (!answer) {
                        return NEVER;
                    }
                    return this.gemeindeAntragService.deleteAllAntrage(
                        this.formGroup.value.periode,
                        this.formGroup.value.antragTyp
                    );
                })
            )
            .subscribe(
                () => {
                    this.loadAntragList();
                    this.cd.markForCheck();
                },
                err => {
                    const msg = this.translate.instant('DELETE_ANTRAEGE_ERROR');
                    this.errorService.clearAll();
                    this.errorService.addMesageAsError(msg);
                    LOG.error(err);
                }
            );
    }

    public deleteGemeindeAntrag(antrag: DVAntragListItem): void {
        this.openRemoveDialog$(antrag.periode.gesuchsperiodeString)
            .pipe(
                concatMap(answer => {
                    if (!answer) {
                        return NEVER;
                    }
                    const gemeinde = this.gemeinden.find(
                        g => g.name === antrag.gemeinde
                    );
                    return this.gemeindeAntragService.deleteGemeindeAntrag(
                        antrag.periode,
                        gemeinde.id,
                        antrag.antragTyp
                    );
                })
            )
            .subscribe(
                () => {
                    this.errorService.addMesageAsInfo(
                        this.translate.instant('GEMEINDE_ANTRAG_GELOESCHT', {
                            typ: antrag.antragTyp,
                            periode: antrag.periodenString,
                            gemeinde: antrag.gemeinde
                        })
                    );
                    this.loadAntragList();
                    this.cd.markForCheck();
                },
                err => {
                    const msg = this.translate.instant('DELETE_ANTRAEGE_ERROR');
                    this.errorService.clearAll();
                    this.errorService.addMesageAsError(msg);
                    LOG.error(err);
                }
            );
    }

    private openRemoveDialog$(periode: string): Observable<boolean> {
        const dialogConfig = new MatDialogConfig();
        dialogConfig.data = {
            title: this.translate.instant('WIRKLICH_LOESCHEN', {
                periode: periode
            })
        };
        return this.dialog
            .open(DvNgRemoveDialogComponent, dialogConfig)
            .afterClosed();
    }

    private checkDeleteAllPossible$(): void {
        const promise = this.applicationPropertyRS.isDevMode();
        this.latsDeletePossible$ = from(promise).pipe(
            map(
                isDevmode =>
                    this.authService.isRole(TSRole.SUPER_ADMIN) && isDevmode
            )
        );
    }

    private initAntragTypes(): void {
        const principal$ = this.authService.principal$.pipe(
            filter(principal => !!principal)
        );
        const properties$ = from(
            this.applicationPropertyRS.getPublicPropertiesCached()
        );

        combineLatest([principal$, properties$]).subscribe(
            data => {
                this.types = this.getFilterAntragTypes(data[1]);
                this.creatableTypes = this.getCreatableAntragTypes(data[1]);
                if (this.creatableTypes.length === 1) {
                    this.formGroup.controls.antragTyp.setValue(
                        this.creatableTypes[0]
                    );
                }
                this.cd.markForCheck();
            },
            error => {
                LOG.error(error);
            }
        );
    }

    private getFilterAntragTypes(
        config: TSPublicAppConfig
    ): TSGemeindeAntragTyp[] {
        let types = this.gemeindeAntragService.getFilterableTypesForRole();
        types = this.filterActiveAntragTypes(config, types);
        return types;
    }

    private filterActiveAntragTypes(
        config: TSPublicAppConfig,
        types: TSGemeindeAntragTyp[]
    ): TSGemeindeAntragTyp[] {
        let filteredTypes = types;
        if (!config.ferienbetreuungAktiv) {
            filteredTypes = filteredTypes.filter(
                d => d !== TSGemeindeAntragTyp.FERIENBETREUUNG
            );
        }
        if (!config.lastenausgleichTagesschulenAktiv) {
            filteredTypes = types.filter(
                d => d !== TSGemeindeAntragTyp.LASTENAUSGLEICH_TAGESSCHULEN
            );
        }
        if (!config.gemeindeKennzahlenAktiv) {
            filteredTypes = types.filter(
                d => d !== TSGemeindeAntragTyp.GEMEINDE_KENNZAHLEN
            );
        }
        return filteredTypes;
    }

    private getCreatableAntragTypes(
        config: TSPublicAppConfig
    ): TSGemeindeAntragTyp[] {
        let types = this.gemeindeAntragService.getCreatableTypesForRole();
        types = this.filterActiveAntragTypes(config, types);
        return types;
    }

    public getGesuchsperiodenOptions(): TSGesuchsperiode[] {
        if (this.ferienBetreuungSelected()) {
            return this.gesuchsperiodenFiltered;
        }
        return this.gesuchsperioden;
    }

    private updateGesuchsperioden(): void {
        const startDatePeriode2020 = moment('01.08.2020', 'DD-MM-YYYY');

        if (!this.gesuchsperiodenFiltered) {
            this.gesuchsperiodenFiltered = this.gesuchsperioden.filter(
                gesuchsperiode => !gesuchsperiode.isBefore(startDatePeriode2020)
            );
        }

        if (this.isSelectedGesuchsperiodeBefore(startDatePeriode2020)) {
            this.formGroup.controls.periode.setValue(null);
        }
    }

    private isSelectedGesuchsperiodeBefore(date: moment.Moment): boolean {
        const selectedGesuchsperiodeId = this.formGroup.controls.periode.value;

        if (!selectedGesuchsperiodeId) {
            return false;
        }

        const selectedGesuchsperiode = this.gesuchsperioden.find(
            gesuchsperiode => gesuchsperiode.id === selectedGesuchsperiodeId
        );
        return selectedGesuchsperiode?.isBefore(date);
    }

    public createAntrag(): void {
        if (!this.formGroup.valid) {
            this.triedSending = true;
            return;
        }
        this.errorService.clearAll();
        this.gemeindeAntragService
            .createAntrag(this.formGroup.getRawValue())
            .subscribe(
                () => {
                    this.loadAntragList();
                    this.cd.markForCheck();
                    this.errorService.addMesageAsInfo(
                        this.translate.instant('ANTRAG_ERSTELLT')
                    );
                },
                err => {
                    this.handleCreateAntragErrors(err);
                }
            );
    }

    public navigate(antrag: DVAntragListItem, event: MouseEvent): void {
        const wizardTyp =
            this.gemeindeAntragService.gemeindeAntragTypStringToWizardStepTyp(
                antrag.antragTyp
            );
        this.wizardStepXRS.initFirstStep(wizardTyp, antrag.antragId).subscribe(
            step => {
                const pathName = `${step.wizardTyp}.${step.stepName}`;
                const navObj = {
                    id: antrag.antragId
                };
                if (event.ctrlKey) {
                    const url = this.$state.href(pathName, navObj);
                    window.open(url, '_blank');
                } else {
                    this.$state.go(pathName, navObj);
                }
            },
            error => {
                LOG.error(error);
            }
        );
    }

    public onFilterChange(filterChange: DVAntragListFilter): void {
        this.pagination.start = 0;
        this.filterDebounceSubject.next(filterChange);
    }

    public getStateFilter(): string[] {
        return Object.keys(TSLastenausgleichTagesschuleAngabenGemeindeStatus);
    }

    public onSortChange(sortChange: {
        predicate?: string;
        reverse?: boolean;
    }): void {
        this.sortDebounceSubject.next(sortChange);
    }

    public ferienBetreuungSelected(): boolean {
        return (
            this.formGroup.controls.antragTyp.value ===
            TSGemeindeAntragTyp.FERIENBETREUUNG
        );
    }

    public isMandant(): Observable<boolean> {
        return this.authService.principal$.pipe(
            map(
                principal =>
                    principal &&
                    principal.hasOneOfRoles(TSRoleUtil.getMandantRoles())
            )
        );
    }

    public onAntragTypChange(): void {
        const gemeindeControl = this.formGroup.controls.gemeinde;
        if (this.ferienBetreuungSelected()) {
            gemeindeControl.setValidators([Validators.required]);
            this.updateGesuchsperioden();
        } else {
            gemeindeControl.clearValidators();
        }
        gemeindeControl.updateValueAndValidity({
            onlySelf: true,
            emitEvent: false
        });
        this.formGroup.updateValueAndValidity();
    }

    public canCreateAntrag(): Observable<boolean> {
        return this.authService.principal$.pipe(
            filter(principal => !!principal),
            map(() =>
                this.authService.isOneOfRoles(
                    TSRoleUtil.getFerienbetreuungRoles()
                )
            )
        );
    }

    public calculatePage(): number {
        return this.pagination.calculatePage();
    }

    public onPagination(paginationEvent: DVPaginationEvent): void {
        this.pagination.number = paginationEvent.pageSize;
        this.pagination.start = paginationEvent.page * paginationEvent.pageSize;

        this.paginationChangedSubj.next(this.pagination);
    }

    private handleCreateAntragErrors(errors: TSExceptionReport[]): void {
        LOG.info(errors.map(err => err.customMessage).join('; '));
    }
}
