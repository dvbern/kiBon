/*
 * Copyright (C) 2026 DV Bern AG, Switzerland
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
    Component,
    inject,
    model,
    signal
} from '@angular/core';
import {toSignal} from '@angular/core/rxjs-interop';
import {
    applyWhen,
    disabled,
    form,
    FormField,
    max,
    min,
    required,
    validate
} from '@angular/forms/signals';
import {MatError, MatFormField} from '@angular/material/form-field';
import {MatInput} from '@angular/material/input';
import {TSBetreuungsangebotTyp} from '../../../models/enums/TSBetreuungsangebotTyp';
import {TranslateModule, TranslateService} from '@ngx-translate/core';
import {map} from 'rxjs';
import {SharedModule} from '../../../app/shared/shared.module';
import {GesuchFormError} from '../../shared/form/gesuch-form-error/gesuch-form-error';
import {GesuchFormNumberInput} from '../../shared/form/gesuch-form-number-input/gesuch-form-number-input';
import {
    GesuchFormSelect,
    GesuchFormSelectOption
} from '../../shared/form/gesuch-form-select/gesuch-form-select';
import {GesuchSharedFormLabel} from '../../shared/form/style/gesuch-shared-form-label';
import {GesuchSharedFormLabelContent} from '../../shared/form/style/gesuch-shared-form-label-content';
import {GesuchSharedFormStyleMaterialInputWrapper} from '../../shared/form/style/gesuch-shared-form-style-material-input-wrapper/gesuch-shared-form-style-material-input-wrapper';
import {strictEmail} from '../../shared/form/validators/gesuch-form-validators';
import {GesuchPageHeadingComponent} from '../../shared/heading';
import {GesuchPageLayoutComponent} from '../../shared/page-layout';
import {KibTooltip} from '../../shared/kib-tooltip/kib-tooltip';
import {KibBisherComponent} from '../../shared/kib-bisher/kib-bisher.component';
import {BisherLabel} from '../../shared/kib-bisher/bisher-label';
import {BisherValue} from '../../shared/kib-bisher/bisher-value';
import {GesuchFormCheckbox} from '../../shared/form/gesuch-form-checkbox/gesuch-form-checkbox';

@Component({
    selector: 'kib-gesuch-erwerbspensum-view',
    imports: [
        TranslateModule,
        SharedModule,
        GesuchPageHeadingComponent,
        GesuchPageLayoutComponent,
        GesuchFormNumberInput,
        GesuchFormSelect,
        FormField,
        GesuchSharedFormLabelContent,
        GesuchSharedFormLabel,
        GesuchSharedFormStyleMaterialInputWrapper,
        GesuchFormError,
        MatFormField,
        MatInput,
        MatError,
        KibTooltip,
        KibBisherComponent,
        BisherLabel,
        BisherValue,
        GesuchFormCheckbox
    ],
    templateUrl: './erwerbspensum-view.component.html',
    styleUrl: './erwerbspensum-view.component.scss',
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ErwerbspensumViewComponent {
    hasBisher = model(true);
    bisherValue: number = 90;
    isInvalid = model(false);
    isRequired = model(false);
    isDisabled = model(false);

    private readonly translate = inject(TranslateService);
    private readonly betreuungsangebotTypen = Object.values(
        TSBetreuungsangebotTyp
    );
    betreuungsangebotOptions = toSignal(
        this.translate.stream(this.betreuungsangebotTypen).pipe(
            map((translations: Record<string, string>) =>
                this.betreuungsangebotTypen.map(
                    typ =>
                        ({
                            value: typ,
                            label: translations[typ]
                        }) satisfies GesuchFormSelectOption<TSBetreuungsangebotTyp>
                )
            )
        ),
        {initialValue: []}
    );

    formModel = signal<PoCForm>({
        pensum: 0,
        zweitesPensum: 0,
        fehlerDemoPensum: null,
        fehlerDemoEmail: '',
        betreuungsangebot: null,
        einverstanden: false
    });
    form = form(this.formModel, p => {
        applyWhen(
            p.pensum,
            () => this.isRequired(),
            p => required(p)
        );
        applyWhen(
            p.pensum,
            () => this.isDisabled(),
            p => disabled(p)
        );
        validate(p.pensum, () =>
            this.isInvalid() ? {kind: 'error', message: 'Some error'} : null
        );
        applyWhen(
            p.betreuungsangebot,
            () => this.isRequired(),
            p => required(p)
        );
        applyWhen(
            p.betreuungsangebot,
            () => this.isDisabled(),
            p => disabled(p)
        );
        validate(p.betreuungsangebot, () =>
            this.isInvalid() ? {kind: 'error', message: 'Some error'} : null
        );
        required(p.zweitesPensum);
        required(p.fehlerDemoPensum);
        min(p.fehlerDemoPensum, 10);
        max(p.fehlerDemoPensum, 100);
        required(p.fehlerDemoEmail);
        strictEmail(p.fehlerDemoEmail);
        applyWhen(
            p.einverstanden,
            () => this.isRequired(),
            p => required(p)
        );
        applyWhen(
            p.einverstanden,
            () => this.isDisabled(),
            p => disabled(p)
        );
        validate(p.einverstanden, () =>
            this.isInvalid() ? {kind: 'error', message: 'Some error'} : null
        );
    });
}

interface PoCForm {
    pensum: number | null;
    zweitesPensum: number | null;
    fehlerDemoPensum: number | null;
    fehlerDemoEmail: string;
    betreuungsangebot: TSBetreuungsangebotTyp | null;
    einverstanden: boolean;
}
