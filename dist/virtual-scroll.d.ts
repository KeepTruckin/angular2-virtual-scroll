import { ElementRef, EventEmitter, NgZone, OnChanges, OnDestroy, OnInit, Renderer2, SimpleChanges } from '@angular/core';
import * as i0 from "@angular/core";
export interface ChangeEvent {
    start?: number;
    end?: number;
}
export declare class VirtualScrollComponent implements OnInit, OnChanges, OnDestroy {
    private readonly element;
    private readonly renderer;
    private readonly zone;
    items: any[];
    scrollbarWidth: number;
    scrollbarHeight: number;
    childWidth: number;
    childHeight: number;
    bufferAmount: number;
    scrollAnimationTime: number;
    private refreshHandler;
    private _parentScroll;
    set parentScroll(element: Element | Window);
    get parentScroll(): Element | Window;
    update: EventEmitter<any[]>;
    viewPortItems: any[];
    change: EventEmitter<ChangeEvent>;
    start: EventEmitter<ChangeEvent>;
    end: EventEmitter<ChangeEvent>;
    contentElementRef: ElementRef;
    shimElementRef: ElementRef;
    containerElementRef: ElementRef;
    previousStart: number;
    previousEnd: number;
    startupLoop: boolean;
    currentTween: any;
    private disposeScrollHandler;
    private disposeResizeHandler;
    /** Cache of the last scroll height to prevent setting CSS when not needed. */
    private lastScrollHeight;
    /** Cache of the last top padding to prevent setting CSS when not needed. */
    private lastTopPadding;
    constructor(element: ElementRef, renderer: Renderer2, zone: NgZone);
    ngOnInit(): void;
    ngOnDestroy(): void;
    ngOnChanges(changes: SimpleChanges): void;
    refresh(callback?: Function): void;
    scrollInto(item: any, scrollEndCallback?: Function, doRefresh?: boolean): void;
    private addParentEventHandlers;
    private removeParentEventHandlers;
    private countItemsPerRow;
    private getElementsOffset;
    private calculateDimensions;
    private calculateItems;
    static ɵfac: i0.ɵɵFactoryDeclaration<VirtualScrollComponent, never>;
    static ɵcmp: i0.ɵɵComponentDeclaration<VirtualScrollComponent, "virtual-scroll,[virtualScroll]", ["virtualScroll"], { "items": "items"; "scrollbarWidth": "scrollbarWidth"; "scrollbarHeight": "scrollbarHeight"; "childWidth": "childWidth"; "childHeight": "childHeight"; "bufferAmount": "bufferAmount"; "scrollAnimationTime": "scrollAnimationTime"; "parentScroll": "parentScroll"; }, { "update": "update"; "change": "change"; "start": "start"; "end": "end"; }, ["containerElementRef"], ["*"], false, never>;
}
export declare class VirtualScrollModule {
    static ɵfac: i0.ɵɵFactoryDeclaration<VirtualScrollModule, never>;
    static ɵmod: i0.ɵɵNgModuleDeclaration<VirtualScrollModule, [typeof VirtualScrollComponent], never, [typeof VirtualScrollComponent]>;
    static ɵinj: i0.ɵɵInjectorDeclaration<VirtualScrollModule>;
}
