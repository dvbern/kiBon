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
 *
 */

import {_IdGenerator} from '@angular/cdk/a11y';
import {
    afterRenderEffect,
    ChangeDetectionStrategy,
    Component,
    computed,
    ElementRef,
    inject,
    input,
    model,
    output,
    viewChild
} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {FormCheckboxControl, ValidationError} from '@angular/forms/signals';
import {MatCheckbox} from '@angular/material/checkbox';
import {GesuchFormError} from '../gesuch-form-error/gesuch-form-error';
import {GesuchFormErrorMessageOverrides} from '../gesuch-form-error/gesuch-form-error.util';
import {GesuchSharedFormCheckboxLabel} from '../style/gesuch-shared-form-checkbox-label';

/**
 * Material checkbox for signal forms.
 *
 * ```html
 * <kib-gesuch-form-checkbox [formField]="form.einverstanden" dataTest="einverstanden">
 *     <span kibGesuchSharedFormLabelContent>
 *         {{ 'EINVERSTANDEN' | translate }}
 *     </span>
 * </kib-gesuch-form-checkbox>
 * ```
 *
 * Use `labelPosition="before"` to show the label left of the box.
 */
@Component({
    selector: 'kib-gesuch-form-checkbox',
    imports: [
        FormsModule,
        MatCheckbox,
        GesuchFormError,
        GesuchSharedFormCheckboxLabel
    ],
    templateUrl: './gesuch-form-checkbox.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'tw:block'
    }
})
export class GesuchFormCheckbox implements FormCheckboxControl {
    checked = model(false);
    labelPosition = input<'before' | 'after'>('after');
    errors = input<ValidationError[]>();
    disabled = input<boolean>();
    required = input<boolean>();
    invalid = input<boolean>();
    touched = input<boolean>(false);
    touch = output<void>();
    /** translation keys per error kind, see {@link GesuchFormError} */
    errorMessageOverrides = input<GesuchFormErrorMessageOverrides>({});
    /** set on the `<mat-checkbox>` host, use `cy.getByData('x').click()` in Cypress */
    dataTest = input<string>();

    /** unique per instance, links the error div to the checkbox via aria-describedby */
    protected readonly errorId = `${inject(_IdGenerator).getId(
        'kib-gesuch-form-checkbox-'
    )}-error`;

    protected readonly showError = computed(
        () => (this.errors()?.length ?? 0) > 0 && this.touched()
    );

    private readonly checkbox = viewChild.required(MatCheckbox);
    private readonly checkboxHost = viewChild.required(MatCheckbox, {
        read: ElementRef<HTMLElement>
    });

    constructor() {
        // mat-checkbox has no aria-invalid input and host attributes are not forwarded to the inner <input>
        afterRenderEffect({
            write: () => {
                const input = this.checkboxHost().nativeElement.querySelector(
                    'input[type="checkbox"]'
                );
                if (this.showError()) {
                    input?.setAttribute('aria-invalid', 'true');
                } else {
                    input?.removeAttribute('aria-invalid');
                }
            }
        });
    }

    public focus(): void {
        this.checkbox().focus();
    }
}
