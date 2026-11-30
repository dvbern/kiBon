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
import {Directive, input} from '@angular/core';

/** label text next to a checkbox: same typography as {@link GesuchSharedFormLabel}, but inline */
@Directive({
    selector: '[kibGesuchSharedFormCheckboxLabel]',
    host: {
        class: "tw:text-[1.4rem] tw:font-normal tw:tracking-[0.1rem] tw:leading-[normal] tw:text-black tw:font-['Open_Sans',Arial,Helvetica,sans-serif]",
        "[class.tw:after:content-['_*']]": 'required()'
    }
})
export class GesuchSharedFormCheckboxLabel {
    required = input(false);
}
