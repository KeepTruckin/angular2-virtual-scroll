import { Component, ContentChild, ElementRef, EventEmitter, Input, NgModule, NgZone, Output, ViewChild, } from '@angular/core';
import $ from 'jquery';
import * as i0 from "@angular/core";
const SCROLL_INTO_ANIM_DURATION = 400;
export class VirtualScrollComponent {
    set parentScroll(element) {
        if (this._parentScroll === element) {
            return;
        }
        this._parentScroll = element;
        this.addParentEventHandlers(this._parentScroll);
    }
    get parentScroll() {
        return this._parentScroll;
    }
    constructor(element, renderer, zone) {
        this.element = element;
        this.renderer = renderer;
        this.zone = zone;
        this.items = [];
        this.bufferAmount = 0;
        this.scrollAnimationTime = 1500;
        this.refreshHandler = () => {
            this.refresh();
        };
        this.update = new EventEmitter();
        this.change = new EventEmitter();
        this.start = new EventEmitter();
        this.end = new EventEmitter();
        this.startupLoop = true;
        /** Cache of the last scroll height to prevent setting CSS when not needed. */
        this.lastScrollHeight = -1;
        /** Cache of the last top padding to prevent setting CSS when not needed. */
        this.lastTopPadding = -1;
    }
    ngOnInit() {
        this.scrollbarWidth = 0; // this.element.nativeElement.offsetWidth - this.element.nativeElement.clientWidth;
        this.scrollbarHeight = 0; // this.element.nativeElement.offsetHeight - this.element.nativeElement.clientHeight;
        if (!this.parentScroll) {
            this.addParentEventHandlers(this.element.nativeElement);
        }
    }
    ngOnDestroy() {
        this.removeParentEventHandlers();
    }
    ngOnChanges(changes) {
        this.previousStart = undefined;
        this.previousEnd = undefined;
        const items = changes.items || {};
        if (changes.items != undefined && items.previousValue == undefined || (items.previousValue != undefined && items.previousValue.length === 0)) {
            this.startupLoop = true;
        }
        this.refresh();
    }
    refresh(callback = undefined) {
        this.zone.runOutsideAngular(() => {
            requestAnimationFrame(() => {
                this.calculateItems();
                if (callback) {
                    callback();
                }
            });
        });
    }
    scrollInto(item, scrollEndCallback = undefined, doRefresh = true) {
        let el = this.parentScroll instanceof Window ? document.body : this.parentScroll || this.element.nativeElement;
        let $el = $(el);
        let index = (this.items || []).indexOf(item);
        if (index < 0 || index >= (this.items || []).length)
            return;
        let d = this.calculateDimensions();
        if (index >= this.previousStart && index <= this.previousEnd) {
            //can accurately scroll to a rendered item using its offsetTop
            var itemElem = document.getElementById(item.id);
            if (doRefresh) {
                let scrollTop = this.lastTopPadding + itemElem.offsetTop;
                $el.animate({ scrollTop: scrollTop }, SCROLL_INTO_ANIM_DURATION, () => {
                    this.scrollInto(item, scrollEndCallback, false);
                });
            }
            else {
                $el.scrollTop(this.lastTopPadding + itemElem.offsetTop);
                if (scrollEndCallback) {
                    setTimeout(scrollEndCallback, 0);
                }
            }
        }
        else {
            let scrollTop = (Math.floor(index / d.itemsPerRow) * d.childHeight);
            //- (d.childHeight * Math.min(index, this.bufferAmount));
            $el.animate({ scrollTop: scrollTop }, SCROLL_INTO_ANIM_DURATION, () => {
                this.scrollInto(item, scrollEndCallback, false);
            });
        }
        /*let scrollTop = (Math.floor(index / d.itemsPerRow) * d.childHeight)
          - (d.childHeight * Math.min(index, this.bufferAmount));
    
        if (this.currentTween != undefined) this.currentTween.stop()
        this.currentTween = new tween.Tween({ scrollTop: el.scrollTop })
          .to({ scrollTop }, this.scrollAnimationTime)
          .easing(tween.Easing.Quadratic.Out)
          .onUpdate((data) => {
            this.renderer.setProperty(el, 'scrollTop', data.scrollTop);
            this.refresh();
          })
          .start();
    
        const animate = (time?) => {
          this.currentTween.update(time);
          if (this.currentTween._object.scrollTop !== scrollTop) {
            this.zone.runOutsideAngular(() => {
              requestAnimationFrame(animate);
            });
          }
        };
    
        animate();*/
    }
    addParentEventHandlers(parentScroll) {
        this.removeParentEventHandlers();
        if (parentScroll) {
            this.zone.runOutsideAngular(() => {
                this.disposeScrollHandler =
                    this.renderer.listen(parentScroll, 'scroll', this.refreshHandler);
                if (parentScroll instanceof Window) {
                    this.disposeScrollHandler =
                        this.renderer.listen('window', 'resize', this.refreshHandler);
                }
            });
        }
    }
    removeParentEventHandlers() {
        if (this.disposeScrollHandler) {
            this.disposeScrollHandler();
            this.disposeScrollHandler = undefined;
        }
        if (this.disposeResizeHandler) {
            this.disposeResizeHandler();
            this.disposeResizeHandler = undefined;
        }
    }
    countItemsPerRow() {
        return 1;
        /*let offsetTop;
        let itemsPerRow;
        let children = this.contentElementRef.nativeElement.children;
        for (itemsPerRow = 0; itemsPerRow < children.length; itemsPerRow++) {
          if (offsetTop != undefined && offsetTop !== children[itemsPerRow].offsetTop) break;
          offsetTop = children[itemsPerRow].offsetTop;
        }
        return itemsPerRow;*/
    }
    getElementsOffset() {
        let offsetTop = 0;
        if (this.containerElementRef && this.containerElementRef.nativeElement) {
            offsetTop += this.containerElementRef.nativeElement.offsetTop;
        }
        if (this.parentScroll) {
            offsetTop += this.element.nativeElement.offsetTop;
        }
        return offsetTop;
    }
    calculateDimensions() {
        let el = this.parentScroll instanceof Window ? document.body : this.parentScroll || this.element.nativeElement;
        let items = this.items || [];
        let itemCount = items.length;
        let viewWidth = el.clientWidth - this.scrollbarWidth;
        let viewHeight = el.clientHeight - this.scrollbarHeight;
        let contentDimensions;
        if (this.childWidth == undefined || this.childHeight == undefined) {
            let content = this.contentElementRef.nativeElement;
            if (this.containerElementRef && this.containerElementRef.nativeElement) {
                content = this.containerElementRef.nativeElement;
            }
            contentDimensions = content.children[0] ? content.children[0].getBoundingClientRect() : {
                width: viewWidth,
                height: viewHeight
            };
        }
        let childWidth = this.childWidth || contentDimensions.width;
        let childHeight = this.childHeight || contentDimensions.height;
        let itemsPerRow = Math.max(1, this.countItemsPerRow());
        let itemsPerRowByCalc = Math.max(1, Math.floor(viewWidth / childWidth));
        let itemsPerCol = Math.max(1, Math.floor(viewHeight / childHeight));
        let elScrollTop = this.parentScroll instanceof Window
            ? (window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0)
            : el.scrollTop;
        let scrollTop = Math.max(0, elScrollTop);
        const scrollHeight = childHeight * itemCount / itemsPerRow;
        if (itemsPerCol === 1 && Math.floor(scrollTop / scrollHeight * itemCount) + itemsPerRowByCalc >= itemCount) {
            itemsPerRow = itemsPerRowByCalc;
        }
        if (scrollHeight !== this.lastScrollHeight) {
            this.renderer.setStyle(this.shimElementRef.nativeElement, 'height', `${scrollHeight}px`);
            this.lastScrollHeight = scrollHeight;
        }
        return {
            itemCount: itemCount,
            viewWidth: viewWidth,
            viewHeight: viewHeight,
            childWidth: childWidth,
            childHeight: childHeight,
            itemsPerRow: itemsPerRow,
            itemsPerCol: itemsPerCol,
            itemsPerRowByCalc: itemsPerRowByCalc,
            scrollHeight,
        };
    }
    calculateItems() {
        NgZone.assertNotInAngularZone();
        let el = this.parentScroll instanceof Window ? document.body : this.parentScroll || this.element.nativeElement;
        let d = this.calculateDimensions();
        let items = this.items || [];
        let offsetTop = this.getElementsOffset();
        let elScrollTop = this.parentScroll instanceof Window
            ? (window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0)
            : el.scrollTop;
        if (elScrollTop > d.scrollHeight) {
            elScrollTop = d.scrollHeight + offsetTop;
        }
        let scrollTop = Math.max(0, elScrollTop - offsetTop);
        // Optimization: do not update start and end indexes until scroll reaches the end of list
        // if (this.previousStart !== undefined && this.previousEnd !== undefined) {
        //   let A = scrollTop;
        //   let B = this.lastTopPadding;
        //   let C = this.lastTopPadding + ((this.previousEnd - this.previousStart) * d.childHeight);
        //   let D = scrollTop + d.viewHeight;
        //   let H = d.childHeight * 1;
        //   if (A - B > H && C - D > H) {
        //     return;
        //   }
        // }
        let indexByScrollTop = scrollTop / d.scrollHeight * d.itemCount / d.itemsPerRow;
        let end = Math.min(d.itemCount, Math.ceil(indexByScrollTop) * d.itemsPerRow + d.itemsPerRow * (d.itemsPerCol + 1));
        let maxStartEnd = end;
        const modEnd = end % d.itemsPerRow;
        if (modEnd) {
            maxStartEnd = end + d.itemsPerRow - modEnd;
        }
        let maxStart = Math.max(0, maxStartEnd - d.itemsPerCol * d.itemsPerRow - d.itemsPerRow);
        let start = Math.min(maxStart, Math.floor(indexByScrollTop) * d.itemsPerRow);
        const topPadding = (items == null || items.length === 0) ? 0 : (d.childHeight * Math.ceil(start / d.itemsPerRow) - (d.childHeight * Math.min(start, this.bufferAmount)));
        if (topPadding !== this.lastTopPadding) {
            this.renderer.setStyle(this.contentElementRef.nativeElement, 'transform', `translateY(${topPadding}px)`);
            this.renderer.setStyle(this.contentElementRef.nativeElement, 'webkitTransform', `translateY(${topPadding}px)`);
            this.lastTopPadding = topPadding;
        }
        start = !isNaN(start) ? start : -1;
        end = !isNaN(end) ? end : -1;
        start -= this.bufferAmount;
        start = Math.max(0, start);
        end += this.bufferAmount;
        end = Math.min(items.length, end);
        if (start !== this.previousStart || end !== this.previousEnd) {
            this.zone.run(() => {
                // update the scroll list
                this.viewPortItems = items.slice(start, end);
                this.update.emit(this.viewPortItems);
                // emit 'start' event
                if (start !== this.previousStart && this.startupLoop === false) {
                    this.start.emit({ start, end });
                }
                // emit 'end' event
                if (end !== this.previousEnd && this.startupLoop === false) {
                    this.end.emit({ start, end });
                }
                this.previousStart = start;
                this.previousEnd = end;
                if (this.startupLoop === true) {
                    this.refresh();
                }
                else {
                    this.change.emit({ start, end });
                }
            });
        }
        else if (this.startupLoop === true) {
            this.startupLoop = false;
            this.refresh();
        }
        if (end === items.length) {
            var contentHeight = this.contentElementRef.nativeElement.offsetHeight;
            var delta = contentHeight - (d.childHeight * (end - start));
            //console.log('jkdelta', this.topPadding, contentHeight, this.scrollHeight + delta, this.scrollHeight, delta);
            if (delta !== 0) {
                this.renderer.setStyle(this.shimElementRef.nativeElement, 'height', `${this.lastScrollHeight + delta}px`);
                this.lastScrollHeight += delta;
            }
        }
    }
}
VirtualScrollComponent.ɵfac = i0.ɵɵngDeclareFactory({ minVersion: "12.0.0", version: "15.2.10", ngImport: i0, type: VirtualScrollComponent, deps: [{ token: i0.ElementRef }, { token: i0.Renderer2 }, { token: i0.NgZone }], target: i0.ɵɵFactoryTarget.Component });
VirtualScrollComponent.ɵcmp = i0.ɵɵngDeclareComponent({ minVersion: "14.0.0", version: "15.2.10", type: VirtualScrollComponent, selector: "virtual-scroll,[virtualScroll]", inputs: { items: "items", scrollbarWidth: "scrollbarWidth", scrollbarHeight: "scrollbarHeight", childWidth: "childWidth", childHeight: "childHeight", bufferAmount: "bufferAmount", scrollAnimationTime: "scrollAnimationTime", parentScroll: "parentScroll" }, outputs: { update: "update", change: "change", start: "start", end: "end" }, host: { properties: { "style.overflow-y": "parentScroll ? 'hidden' : 'auto'" } }, queries: [{ propertyName: "containerElementRef", first: true, predicate: ["container"], descendants: true }], viewQueries: [{ propertyName: "contentElementRef", first: true, predicate: ["content"], descendants: true, read: ElementRef }, { propertyName: "shimElementRef", first: true, predicate: ["shim"], descendants: true, read: ElementRef }], exportAs: ["virtualScroll"], usesOnChanges: true, ngImport: i0, template: `
    <div class="total-padding" #shim></div>
    <div class="scrollable-content" #content>
      <ng-content></ng-content>
    </div>
  `, isInline: true, styles: [":host{overflow:hidden;position:relative;display:block;-webkit-overflow-scrolling:touch}.scrollable-content{top:0;left:0;width:100%;height:100%;position:absolute}.total-padding{width:1px;opacity:0}\n"] });
i0.ɵɵngDeclareClassMetadata({ minVersion: "12.0.0", version: "15.2.10", ngImport: i0, type: VirtualScrollComponent, decorators: [{
            type: Component,
            args: [{ selector: 'virtual-scroll,[virtualScroll]', exportAs: 'virtualScroll', template: `
    <div class="total-padding" #shim></div>
    <div class="scrollable-content" #content>
      <ng-content></ng-content>
    </div>
  `, host: {
                        '[style.overflow-y]': "parentScroll ? 'hidden' : 'auto'"
                    }, styles: [":host{overflow:hidden;position:relative;display:block;-webkit-overflow-scrolling:touch}.scrollable-content{top:0;left:0;width:100%;height:100%;position:absolute}.total-padding{width:1px;opacity:0}\n"] }]
        }], ctorParameters: function () { return [{ type: i0.ElementRef }, { type: i0.Renderer2 }, { type: i0.NgZone }]; }, propDecorators: { items: [{
                type: Input
            }], scrollbarWidth: [{
                type: Input
            }], scrollbarHeight: [{
                type: Input
            }], childWidth: [{
                type: Input
            }], childHeight: [{
                type: Input
            }], bufferAmount: [{
                type: Input
            }], scrollAnimationTime: [{
                type: Input
            }], parentScroll: [{
                type: Input
            }], update: [{
                type: Output
            }], change: [{
                type: Output
            }], start: [{
                type: Output
            }], end: [{
                type: Output
            }], contentElementRef: [{
                type: ViewChild,
                args: ['content', { read: ElementRef }]
            }], shimElementRef: [{
                type: ViewChild,
                args: ['shim', { read: ElementRef }]
            }], containerElementRef: [{
                type: ContentChild,
                args: ['container']
            }] } });
export class VirtualScrollModule {
}
VirtualScrollModule.ɵfac = i0.ɵɵngDeclareFactory({ minVersion: "12.0.0", version: "15.2.10", ngImport: i0, type: VirtualScrollModule, deps: [], target: i0.ɵɵFactoryTarget.NgModule });
VirtualScrollModule.ɵmod = i0.ɵɵngDeclareNgModule({ minVersion: "14.0.0", version: "15.2.10", ngImport: i0, type: VirtualScrollModule, declarations: [VirtualScrollComponent], exports: [VirtualScrollComponent] });
VirtualScrollModule.ɵinj = i0.ɵɵngDeclareInjector({ minVersion: "12.0.0", version: "15.2.10", ngImport: i0, type: VirtualScrollModule });
i0.ɵɵngDeclareClassMetadata({ minVersion: "12.0.0", version: "15.2.10", ngImport: i0, type: VirtualScrollModule, decorators: [{
            type: NgModule,
            args: [{
                    exports: [VirtualScrollComponent],
                    declarations: [VirtualScrollComponent]
                }]
        }] });
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoidmlydHVhbC1zY3JvbGwuanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi9zcmMvdmlydHVhbC1zY3JvbGwudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6IkFBQUEsT0FBTyxFQUNMLFNBQVMsRUFDVCxZQUFZLEVBQ1osVUFBVSxFQUNWLFlBQVksRUFDWixLQUFLLEVBQ0wsUUFBUSxFQUNSLE1BQU0sRUFJTixNQUFNLEVBR04sU0FBUyxHQUNWLE1BQU0sZUFBZSxDQUFDO0FBRXZCLE9BQU8sQ0FBQyxNQUFNLFFBQVEsQ0FBQzs7QUFRdkIsTUFBTSx5QkFBeUIsR0FBRyxHQUFHLENBQUM7QUFrQ3RDLE1BQU0sT0FBTyxzQkFBc0I7SUEyQmpDLElBQ0ksWUFBWSxDQUFDLE9BQXlCO1FBQ3hDLElBQUksSUFBSSxDQUFDLGFBQWEsS0FBSyxPQUFPLEVBQUU7WUFDbEMsT0FBTztTQUNSO1FBQ0QsSUFBSSxDQUFDLGFBQWEsR0FBRyxPQUFPLENBQUM7UUFDN0IsSUFBSSxDQUFDLHNCQUFzQixDQUFDLElBQUksQ0FBQyxhQUFhLENBQUMsQ0FBQztJQUNsRCxDQUFDO0lBRUQsSUFBSSxZQUFZO1FBQ2QsT0FBTyxJQUFJLENBQUMsYUFBYSxDQUFDO0lBQzVCLENBQUM7SUFzQ0QsWUFDbUIsT0FBbUIsRUFDbkIsUUFBbUIsRUFDbkIsSUFBWTtRQUZaLFlBQU8sR0FBUCxPQUFPLENBQVk7UUFDbkIsYUFBUSxHQUFSLFFBQVEsQ0FBVztRQUNuQixTQUFJLEdBQUosSUFBSSxDQUFRO1FBNUUvQixVQUFLLEdBQVUsRUFBRSxDQUFDO1FBZWxCLGlCQUFZLEdBQVcsQ0FBQyxDQUFDO1FBR3pCLHdCQUFtQixHQUFXLElBQUksQ0FBQztRQUUzQixtQkFBYyxHQUFHLEdBQUcsRUFBRTtZQUM1QixJQUFJLENBQUMsT0FBTyxFQUFFLENBQUM7UUFDakIsQ0FBQyxDQUFDO1FBZ0JGLFdBQU0sR0FBd0IsSUFBSSxZQUFZLEVBQVMsQ0FBQztRQUl4RCxXQUFNLEdBQThCLElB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LElBQUksRUFBRSxVQUFVLEVBQUU7Z0JBSTFDLGNBQWM7c0JBRGIsU0FBUzt1QkFBQyxNQUFNLEVBQUUsRUFBRSxJQUFJLEVBQUUsVUFBVSxFQUFFO2dCQUl2QyxtQkFBbUI7c0JBRGxCLFlBQVk7dUJBQUMsV0FBVzs7QUF5VDNCLE1BQU0sT0FBTyxtQkFBbUI7O2lIQUFuQixtQkFBbUI7a0hBQW5CLG1CQUFtQixpQkFwWG5CLHNCQUFzQixhQUF0QixzQkFBc0I7a0hBb1h0QixtQkFBbUI7NEZBQW5CLG1CQUFtQjtrQkFKL0IsUUFBUTttQkFBQztvQkFDUixPQUFPLEVBQUUsQ0FBQyxzQkFBc0IsQ0FBQztvQkFDakMsWUFBWSxFQUFFLENBQUMsc0JBQXNCLENBQUM7aUJBQ3ZDIiwic291cmNlc0NvbnRlbnQiOlsiaW1wb3J0IHtcbiAgQ29tcG9uZW50LFxuICBDb250ZW50Q2hpbGQsXG4gIEVsZW1lbnRSZWYsXG4gIEV2ZW50RW1pdHRlcixcbiAgSW5wdXQsXG4gIE5nTW9kdWxlLFxuICBOZ1pvbmUsXG4gIE9uQ2hhbmdlcyxcbiAgT25EZXN0cm95LFxuICBPbkluaXQsXG4gIE91dHB1dCxcbiAgUmVuZGVyZXIyLFxuICBTaW1wbGVDaGFuZ2VzLFxuICBWaWV3Q2hpbGQsXG59IGZyb20gJ0Bhbmd1bGFyL2NvcmUnO1xuXG5pbXBvcnQgJCBmcm9tICdqcXVlcnknO1xuLy9pbXBvcnQgKiBhcyB0d2VlbiBmcm9tICdAdHdlZW5qcy90d2Vlbi5qcydcblxuZXhwb3J0IGludGVyZmFjZSBDaGFuZ2VFdmVudCB7XG4gIHN0YXJ0PzogbnVtYmVyO1xuICBlbmQ/OiBudW1iZXI7XG59XG5cbmNvbnN0IFNDUk9MTF9JTlRPX0FOSU1fRFVSQVRJT04gPSA0MDA7XG5cbkBDb21wb25lbnQoe1xuICBzZWxlY3RvcjogJ3ZpcnR1YWwtc2Nyb2xsLFt2aXJ0dWFsU2Nyb2xsXScsXG4gIGV4cG9ydEFzOiAndmlydHVhbFNjcm9sbCcsXG4gIHRlbXBsYXRlOiBgXG4gICAgPGRpdiBjbGFzcz1cInRvdGFsLXBhZGRpbmdcIiAjc2hpbT48L2Rpdj5cbiAgICA8ZGl2IGNsYXNzPVwic2Nyb2xsYWJsZS1jb250ZW50XCIgI2NvbnRlbnQ+XG4gICAgICA8bmctY29udGVudD48L25nLWNvbnRlbnQ+XG4gICAgPC9kaXY+XG4gIGAsXG4gIGhvc3Q6IHtcbiAgICAnW3N0eWxlLm92ZXJmbG93LXldJzogXCJwYXJlbnRTY3JvbGwgPyAnaGlkZGVuJyA6ICdhdXRvJ1wiXG4gIH0sXG4gIHN0eWxlczogW2BcbiAgICA6aG9zdCB7XG4gICAgICBvdmVyZmxvdzogaGlkZGVuO1xuICAgICAgcG9zaXRpb246IHJlbGF0aXZlO1xuXHQgIGRpc3BsYXk6IGJsb2NrO1xuICAgICAgLXdlYmtpdC1vdmVyZmxvdy1zY3JvbGxpbmc6IHRvdWNoO1xuICAgIH1cbiAgICAuc2Nyb2xsYWJsZS1jb250ZW50IHtcbiAgICAgIHRvcDogMDtcbiAgICAgIGxlZnQ6IDA7XG4gICAgICB3aWR0aDogMTAwJTtcbiAgICAgIGhlaWdodDogMTAwJTtcbiAgICAgIHBvc2l0aW9uOiBhYnNvbHV0ZTtcbiAgICB9XG4gICAgLnRvdGFsLXBhZGRpbmcge1xuICAgICAgd2lkdGg6IDFweDtcbiAgICAgIG9wYWNpdHk6IDA7XG4gICAgfVxuICBgXVxufSlcbmV4cG9ydCBjbGFzcyBWaXJ0dWFsU2Nyb2xsQ29tcG9uZW50IGltcGxlbWVudHMgT25Jbml0LCBPbkNoYW5nZXMsIE9uRGVzdHJveSB7XG5cbiAgQElucHV0KClcbiAgaXRlbXM6IGFueVtdID0gW107XG5cbiAgQElucHV0KClcbiAgc2Nyb2xsYmFyV2lkdGg6IG51bWJlcjtcblxuICBASW5wdXQoKVxuICBzY3JvbGxiYXJIZWlnaHQ6IG51bWJlcjtcblxuICBASW5wdXQoKVxuICBjaGlsZFdpZHRoOiBudW1iZXI7XG5cbiAgQElucHV0KClcbiAgY2hpbGRIZWlnaHQ6IG51bWJlcjtcblxuICBASW5wdXQoKVxuICBidWZmZXJBbW91bnQ6IG51bWJlciA9IDA7XG5cbiAgQElucHV0KClcbiAgc2Nyb2xsQW5pbWF0aW9uVGltZTogbnVtYmVyID0gMTUwMDtcblxuICBwcml2YXRlIHJlZnJlc2hIYW5kbGVyID0gKCkgPT4ge1xuICAgIHRoaXMucmVmcmVzaCgpO1xuICB9O1xuICBwcml2YXRlIF9wYXJlbnRTY3JvbGw6IEVsZW1lbnQgfCBXaW5kb3c7XG4gIEBJbnB1dCgpXG4gIHNldCBwYXJlbnRTY3JvbGwoZWxlbWVudDogRWxlbWVudCB8IFdpbmRvdykge1xuICAgIGlmICh0aGlzLl9wYXJlbnRTY3JvbGwgPT09IGVsZW1lbnQpIHtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgdGhpcy5fcGFyZW50U2Nyb2xsID0gZWxlbWVudDtcbiAgICB0aGlzLmFkZFBhcmVudEV2ZW50SGFuZGxlcnModGhpcy5fcGFyZW50U2Nyb2xsKTtcbiAgfVxuXG4gIGdldCBwYXJlbnRTY3JvbGwoKTogRWxlbWVudCB8IFdpbmRvdyB7XG4gICAgcmV0dXJuIHRoaXMuX3BhcmVudFNjcm9sbDtcbiAgfVxuXG4gIEBPdXRwdXQoKVxuICB1cGRhdGU6IEV2ZW50RW1pdHRlcjxhbnlbXT4gPSBuZXcgRXZlbnRFbWl0dGVyPGFueVtdPigpO1xuICB2aWV3UG9ydEl0ZW1zOiBhbnlbXTtcblxuICBAT3V0cHV0KClcbiAgY2hhbmdlOiBFdmVudEVtaXR0ZXI8Q2hhbmdlRXZlbnQ+ID0gbmV3IEV2ZW50RW1pdHRlcjxDaGFuZ2VFdmVudD4oKTtcblxuICBAT3V0cHV0KClcbiAgc3RhcnQ6IEV2ZW50RW1pdHRlcjxDaGFuZ2VFdmVudD4gPSBuZXcgRXZlbnRFbWl0dGVyPENoYW5nZUV2ZW50PigpO1xuXG4gIEBPdXRwdXQoKVxuICBlbmQ6IEV2ZW50RW1pdHRlcjxDaGFuZ2VFdmVudD4gPSBuZXcgRXZlbnRFbWl0dGVyPENoYW5nZUV2ZW50PigpO1xuXG4gIEBWaWV3Q2hpbGQoJ2NvbnRlbnQnLCB7IHJlYWQ6IEVsZW1lbnRSZWYgfSlcbiAgY29udGVudEVsZW1lbnRSZWY6IEVsZW1lbnRSZWY7XG5cbiAgQFZpZXdDaGlsZCgnc2hpbScsIHsgcmVhZDogRWxlbWVudFJlZiB9KVxuICBzaGltRWxlbWVudFJlZjogRWxlbWVudFJlZjtcblxuICBAQ29udGVudENoaWxkKCdjb250YWluZXInKVxuICBjb250YWluZXJFbGVtZW50UmVmOiBFbGVtZW50UmVmO1xuXG4gIHByZXZpb3VzU3RhcnQ6IG51bWJlcjtcbiAgcHJldmlvdXNFbmQ6IG51bWJlcjtcbiAgc3RhcnR1cExvb3A6IGJvb2xlYW4gPSB0cnVlO1xuICBjdXJyZW50VHdlZW46IGFueTtcblxuICBwcml2YXRlIGRpc3Bvc2VTY3JvbGxIYW5kbGVyOiAoKSA9PiB2b2lkIHwgdW5kZWZpbmVkO1xuICBwcml2YXRlIGRpc3Bvc2VSZXNpemVIYW5kbGVyOiAoKSA9PiB2b2lkIHwgdW5kZWZpbmVkO1xuXG4gIC8qKiBDYWNoZSBvZiB0aGUgbGFzdCBzY3JvbGwgaGVpZ2h0IHRvIHByZXZlbnQgc2V0dGluZyBDU1Mgd2hlbiBub3QgbmVlZGVkLiAqL1xuICBwcml2YXRlIGxhc3RTY3JvbGxIZWlnaHQgPSAtMTtcblxuICAvKiogQ2FjaGUgb2YgdGhlIGxhc3QgdG9wIHBhZGRpbmcgdG8gcHJldmVudCBzZXR0aW5nIENTUyB3aGVuIG5vdCBuZWVkZWQuICovXG4gIHByaXZhdGUgbGFzdFRvcFBhZGRpbmcgPSAtMTtcblxuICBjb25zdHJ1Y3RvcihcbiAgICBwcml2YXRlIHJlYWRvbmx5IGVsZW1lbnQ6IEVsZW1lbnRSZWYsXG4gICAgcHJpdmF0ZSByZWFkb25seSByZW5kZXJlcjogUmVuZGVyZXIyLFxuICAgIHByaXZhdGUgcmVhZG9ubHkgem9uZTogTmdab25lKSB7IH1cblxuICBuZ09uSW5pdCgpIHtcbiAgICB0aGlzLnNjcm9sbGJhcldpZHRoID0gMDsgLy8gdGhpcy5lbGVtZW50Lm5hdGl2ZUVsZW1lbnQub2Zmc2V0V2lkdGggLSB0aGlzLmVsZW1lbnQubmF0aXZlRWxlbWVudC5jbGllbnRXaWR0aDtcbiAgICB0aGlzLnNjcm9sbGJhckhlaWdodCA9IDA7IC8vIHRoaXMuZWxlbWVudC5uYXRpdmVFbGVtZW50Lm9mZnNldEhlaWdodCAtIHRoaXMuZWxlbWVudC5uYXRpdmVFbGVtZW50LmNsaWVudEhlaWdodDtcblxuICAgIGlmICghdGhpcy5wYXJlbnRTY3JvbGwpIHtcbiAgICAgIHRoaXMuYWRkUGFyZW50RXZlbnRIYW5kbGVycyh0aGlzLmVsZW1lbnQubmF0aXZlRWxlbWVudCk7XG4gICAgfVxuICB9XG5cbiAgbmdPbkRlc3Ryb3koKSB7XG4gICAgdGhpcy5yZW1vdmVQYXJlbnRFdmVudEhhbmRsZXJzKCk7XG4gIH1cblxuICBuZ09uQ2hhbmdlcyhjaGFuZ2VzOiBTaW1wbGVDaGFuZ2VzKSB7XG4gICAgdGhpcy5wcmV2aW91c1N0YXJ0ID0gdW5kZWZpbmVkO1xuICAgIHRoaXMucHJldmlvdXNFbmQgPSB1bmRlZmluZWQ7XG4gICAgY29uc3QgaXRlbXMgPSAoY2hhbmdlcyBhcyBhbnkpLml0ZW1zIHx8IHt9O1xuICAgIGlmICgoY2hhbmdlcyBhcyBhbnkpLml0ZW1zICE9IHVuZGVmaW5lZCAmJiBpdGVtcy5wcmV2aW91c1ZhbHVlID09IHVuZGVmaW5lZCB8fCAoaXRlbXMucHJldmlvdXNWYWx1ZSAhPSB1bmRlZmluZWQgJiYgaXRlbXMucHJldmlvdXNWYWx1ZS5sZW5ndGggPT09IDApKSB7XG4gICAgICB0aGlzLnN0YXJ0dXBMb29wID0gdHJ1ZTtcbiAgICB9XG4gICAgdGhpcy5yZWZyZXNoKCk7XG4gIH1cblxuICByZWZyZXNoKGNhbGxiYWNrOiBGdW5jdGlvbiA9IHVuZGVmaW5lZCkge1xuICAgIHRoaXMuem9uZS5ydW5PdXRzaWRlQW5ndWxhcigoKSA9PiB7XG4gICAgICByZXF1ZXN0QW5pbWF0aW9uRnJhbWUoKCkgPT4ge1xuICAgICAgICB0aGlzLmNhbGN1bGF0ZUl0ZW1zKCk7XG4gICAgICAgIGlmIChjYWxsYmFjaykge1xuICAgICAgICAgIGNhbGxiYWNrKCk7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuICAgIH0pO1xuICB9XG5cbiAgc2Nyb2xsSW50byhpdGVtOiBhbnksIHNjcm9sbEVuZENhbGxiYWNrOiBGdW5jdGlvbiA9IHVuZGVmaW5lZCwgZG9SZWZyZXNoOiBib29sZWFuID0gdHJ1ZSkge1xuICAgIGxldCBlbDogRWxlbWVudCA9IHRoaXMucGFyZW50U2Nyb2xsIGluc3RhbmNlb2YgV2luZG93ID8gZG9jdW1lbnQuYm9keSA6IHRoaXMucGFyZW50U2Nyb2xsIHx8IHRoaXMuZWxlbWVudC5uYXRpdmVFbGVtZW50O1xuICAgIGxldCAkZWwgPSAkKGVsKTtcbiAgICBsZXQgaW5kZXg6IG51bWJlciA9ICh0aGlzLml0ZW1zIHx8IFtdKS5pbmRleE9mKGl0ZW0pO1xuICAgIGlmIChpbmRleCA8IDAgfHwgaW5kZXggPj0gKHRoaXMuaXRlbXMgfHwgW10pLmxlbmd0aCkgcmV0dXJuO1xuXG4gICAgbGV0IGQgPSB0aGlzLmNhbGN1bGF0ZURpbWVuc2lvbnMoKTtcblxuICAgIGlmIChpbmRleCA+PSB0aGlzLnByZXZpb3VzU3RhcnQgJiYgaW5kZXggPD0gdGhpcy5wcmV2aW91c0VuZCkge1xuICAgICAgLy9jYW4gYWNjdXJhdGVseSBzY3JvbGwgdG8gYSByZW5kZXJlZCBpdGVtIHVzaW5nIGl0cyBvZmZzZXRUb3BcbiAgICAgIHZhciBpdGVtRWxlbSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKGl0ZW0uaWQpO1xuICAgICAgaWYgKGRvUmVmcmVzaCkge1xuICAgICAgICBsZXQgc2Nyb2xsVG9wID0gdGhpcy5sYXN0VG9wUGFkZGluZyArIGl0ZW1FbGVtLm9mZnNldFRvcDtcbiAgICAgICAgJGVsLmFuaW1hdGUoeyBzY3JvbGxUb3A6IHNjcm9sbFRvcCB9LCBTQ1JPTExfSU5UT19BTklNX0RVUkFUSU9OLCAoKSA9PiB7XG4gICAgICAgICAgdGhpcy5zY3JvbGxJbnRvKGl0ZW0sIHNjcm9sbEVuZENhbGxiYWNrLCBmYWxzZSk7XG4gICAgICAgIH0pO1xuICAgICAgfVxuICAgICAgZWxzZSB7XG4gICAgICAgICRlbC5zY3JvbGxUb3AodGhpcy5sYXN0VG9wUGFkZGluZyArIGl0ZW1FbGVtLm9mZnNldFRvcCk7XG4gICAgICAgIGlmIChzY3JvbGxFbmRDYWxsYmFjaykge1xuICAgICAgICAgIHNldFRpbWVvdXQoc2Nyb2xsRW5kQ2FsbGJhY2ssIDApO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIGxldCBzY3JvbGxUb3AgPSAoTWF0aC5mbG9vcihpbmRleCAvIGQuaXRlbXNQZXJSb3cpICogZC5jaGlsZEhlaWdodClcbiAgICAgICAgLy8tIChkLmNoaWxkSGVpZ2h0ICogTWF0aC5taW4oaW5kZXgsIHRoaXMuYnVmZmVyQW1vdW50KSk7XG4gICAgICAkZWwuYW5pbWF0ZSh7IHNjcm9sbFRvcDogc2Nyb2xsVG9wIH0sIFNDUk9MTF9JTlRPX0FOSU1fRFVSQVRJT04sICgpID0+IHtcbiAgICAgICAgdGhpcy5zY3JvbGxJbnRvKGl0ZW0sIHNjcm9sbEVuZENhbGxiYWNrLCBmYWxzZSk7XG4gICAgICB9KTtcbiAgICB9XG5cbiAgICAvKmxldCBzY3JvbGxUb3AgPSAoTWF0aC5mbG9vcihpbmRleCAvIGQuaXRlbXNQZXJSb3cpICogZC5jaGlsZEhlaWdodClcbiAgICAgIC0gKGQuY2hpbGRIZWlnaHQgKiBNYXRoLm1pbihpbmRleCwgdGhpcy5idWZmZXJBbW91bnQpKTtcblxuICAgIGlmICh0aGlzLmN1cnJlbnRUd2VlbiAhPSB1bmRlZmluZWQpIHRoaXMuY3VycmVudFR3ZWVuLnN0b3AoKVxuICAgIHRoaXMuY3VycmVudFR3ZWVuID0gbmV3IHR3ZWVuLlR3ZWVuKHsgc2Nyb2xsVG9wOiBlbC5zY3JvbGxUb3AgfSlcbiAgICAgIC50byh7IHNjcm9sbFRvcCB9LCB0aGlzLnNjcm9sbEFuaW1hdGlvblRpbWUpXG4gICAgICAuZWFzaW5nKHR3ZWVuLkVhc2luZy5RdWFkcmF0aWMuT3V0KVxuICAgICAgLm9uVXBkYXRlKChkYXRhKSA9PiB7XG4gICAgICAgIHRoaXMucmVuZGVyZXIuc2V0UHJvcGVydHkoZWwsICdzY3JvbGxUb3AnLCBkYXRhLnNjcm9sbFRvcCk7XG4gICAgICAgIHRoaXMucmVmcmVzaCgpO1xuICAgICAgfSlcbiAgICAgIC5zdGFydCgpO1xuXG4gICAgY29uc3QgYW5pbWF0ZSA9ICh0aW1lPykgPT4ge1xuICAgICAgdGhpcy5jdXJyZW50VHdlZW4udXBkYXRlKHRpbWUpO1xuICAgICAgaWYgKHRoaXMuY3VycmVudFR3ZWVuLl9vYmplY3Quc2Nyb2xsVG9wICE9PSBzY3JvbGxUb3ApIHtcbiAgICAgICAgdGhpcy56b25lLnJ1bk91dHNpZGVBbmd1bGFyKCgpID0+IHtcbiAgICAgICAgICByZXF1ZXN0QW5pbWF0aW9uRnJhbWUoYW5pbWF0ZSk7XG4gICAgICAgIH0pO1xuICAgICAgfVxuICAgIH07XG5cbiAgICBhbmltYXRlKCk7Ki9cbiAgfVxuXG4gIHByaXZhdGUgYWRkUGFyZW50RXZlbnRIYW5kbGVycyhwYXJlbnRTY3JvbGw6IEVsZW1lbnQgfCBXaW5kb3cpIHtcbiAgICB0aGlzLnJlbW92ZVBhcmVudEV2ZW50SGFuZGxlcnMoKTtcbiAgICBpZiAocGFyZW50U2Nyb2xsKSB7XG4gICAgICB0aGlzLnpvbmUucnVuT3V0c2lkZUFuZ3VsYXIoKCkgPT4ge1xuICAgICAgICB0aGlzLmRpc3Bvc2VTY3JvbGxIYW5kbGVyID1cbiAgICAgICAgICB0aGlzLnJlbmRlcmVyLmxpc3RlbihwYXJlbnRTY3JvbGwsICdzY3JvbGwnLCB0aGlzLnJlZnJlc2hIYW5kbGVyKTtcbiAgICAgICAgaWYgKHBhcmVudFNjcm9sbCBpbnN0YW5jZW9mIFdpbmRvdykge1xuICAgICAgICAgIHRoaXMuZGlzcG9zZVNjcm9sbEhhbmRsZXIgPVxuICAgICAgICAgICAgdGhpcy5yZW5kZXJlci5saXN0ZW4oJ3dpbmRvdycsICdyZXNpemUnLCB0aGlzLnJlZnJlc2hIYW5kbGVyKTtcbiAgICAgICAgfVxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW1vdmVQYXJlbnRFdmVudEhhbmRsZXJzKCkge1xuICAgIGlmICh0aGlzLmRpc3Bvc2VTY3JvbGxIYW5kbGVyKSB7XG4gICAgICB0aGlzLmRpc3Bvc2VTY3JvbGxIYW5kbGVyKCk7XG4gICAgICB0aGlzLmRpc3Bvc2VTY3JvbGxIYW5kbGVyID0gdW5kZWZpbmVkO1xuICAgIH1cbiAgICBpZiAodGhpcy5kaXNwb3NlUmVzaXplSGFuZGxlcikge1xuICAgICAgdGhpcy5kaXNwb3NlUmVzaXplSGFuZGxlcigpO1xuICAgICAgdGhpcy5kaXNwb3NlUmVzaXplSGFuZGxlciA9IHVuZGVmaW5lZDtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGNvdW50SXRlbXNQZXJSb3coKSB7XG4gICAgcmV0dXJuIDE7XG4gICAgLypsZXQgb2Zmc2V0VG9wO1xuICAgIGxldCBpdGVtc1BlclJvdztcbiAgICBsZXQgY2hpbGRyZW4gPSB0aGlzLmNvbnRlbnRFbGVtZW50UmVmLm5hdGl2ZUVsZW1lbnQuY2hpbGRyZW47XG4gICAgZm9yIChpdGVtc1BlclJvdyA9IDA7IGl0ZW1zUGVyUm93IDwgY2hpbGRyZW4ubGVuZ3RoOyBpdGVtc1BlclJvdysrKSB7XG4gICAgICBpZiAob2Zmc2V0VG9wICE9IHVuZGVmaW5lZCAmJiBvZmZzZXRUb3AgIT09IGNoaWxkcmVuW2l0ZW1zUGVyUm93XS5vZmZzZXRUb3ApIGJyZWFrO1xuICAgICAgb2Zmc2V0VG9wID0gY2hpbGRyZW5baXRlbXNQZXJSb3ddLm9mZnNldFRvcDtcbiAgICB9XG4gICAgcmV0dXJuIGl0ZW1zUGVyUm93OyovXG4gIH1cblxuICBwcml2YXRlIGdldEVsZW1lbnRzT2Zmc2V0KCk6IG51bWJlciB7XG4gICAgbGV0IG9mZnNldFRvcCA9IDA7XG4gICAgaWYgKHRoaXMuY29udGFpbmVyRWxlbWVudFJlZiAmJiB0aGlzLmNvbnRhaW5lckVsZW1lbnRSZWYubmF0aXZlRWxlbWVudCkge1xuICAgICAgb2Zmc2V0VG9wICs9IHRoaXMuY29udGFpbmVyRWxlbWVudFJlZi5uYXRpdmVFbGVtZW50Lm9mZnNldFRvcDtcbiAgICB9XG4gICAgaWYgKHRoaXMucGFyZW50U2Nyb2xsKSB7XG4gICAgICBvZmZzZXRUb3AgKz0gdGhpcy5lbGVtZW50Lm5hdGl2ZUVsZW1lbnQub2Zmc2V0VG9wO1xuICAgIH1cbiAgICByZXR1cm4gb2Zmc2V0VG9wO1xuICB9XG5cbiAgcHJpdmF0ZSBjYWxjdWxhdGVEaW1lbnNpb25zKCkge1xuICAgIGxldCBlbDogRWxlbWVudCA9IHRoaXMucGFyZW50U2Nyb2xsIGluc3RhbmNlb2YgV2luZG93ID8gZG9jdW1lbnQuYm9keSA6IHRoaXMucGFyZW50U2Nyb2xsIHx8IHRoaXMuZWxlbWVudC5uYXRpdmVFbGVtZW50O1xuICAgIGxldCBpdGVtcyA9IHRoaXMuaXRlbXMgfHwgW107XG4gICAgbGV0IGl0ZW1Db3VudCA9IGl0ZW1zLmxlbmd0aDtcbiAgICBsZXQgdmlld1dpZHRoID0gZWwuY2xpZW50V2lkdGggLSB0aGlzLnNjcm9sbGJhcldpZHRoO1xuICAgIGxldCB2aWV3SGVpZ2h0ID0gZWwuY2xpZW50SGVpZ2h0IC0gdGhpcy5zY3JvbGxiYXJIZWlnaHQ7XG5cbiAgICBsZXQgY29udGVudERpbWVuc2lvbnM7XG4gICAgaWYgKHRoaXMuY2hpbGRXaWR0aCA9PSB1bmRlZmluZWQgfHwgdGhpcy5jaGlsZEhlaWdodCA9PSB1bmRlZmluZWQpIHtcbiAgICAgIGxldCBjb250ZW50ID0gdGhpcy5jb250ZW50RWxlbWVudFJlZi5uYXRpdmVFbGVtZW50O1xuICAgICAgaWYgKHRoaXMuY29udGFpbmVyRWxlbWVudFJlZiAmJiB0aGlzLmNvbnRhaW5lckVsZW1lbnRSZWYubmF0aXZlRWxlbWVudCkge1xuICAgICAgICBjb250ZW50ID0gdGhpcy5jb250YWluZXJFbGVtZW50UmVmLm5hdGl2ZUVsZW1lbnQ7XG4gICAgICB9XG4gICAgICBjb250ZW50RGltZW5zaW9ucyA9IGNvbnRlbnQuY2hpbGRyZW5bMF0gPyBjb250ZW50LmNoaWxkcmVuWzBdLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpIDoge1xuICAgICAgICB3aWR0aDogdmlld1dpZHRoLFxuICAgICAgICBoZWlnaHQ6IHZpZXdIZWlnaHRcbiAgICAgIH07XG4gICAgfVxuICAgIGxldCBjaGlsZFdpZHRoID0gdGhpcy5jaGlsZFdpZHRoIHx8IGNvbnRlbnREaW1lbnNpb25zLndpZHRoO1xuICAgIGxldCBjaGlsZEhlaWdodCA9IHRoaXMuY2hpbGRIZWlnaHQgfHwgY29udGVudERpbWVuc2lvbnMuaGVpZ2h0O1xuXG4gICAgbGV0IGl0ZW1zUGVyUm93ID0gTWF0aC5tYXgoMSwgdGhpcy5jb3VudEl0ZW1zUGVyUm93KCkpO1xuICAgIGxldCBpdGVtc1BlclJvd0J5Q2FsYyA9IE1hdGgubWF4KDEsIE1hdGguZmxvb3Iodmlld1dpZHRoIC8gY2hpbGRXaWR0aCkpO1xuICAgIGxldCBpdGVtc1BlckNvbCA9IE1hdGgubWF4KDEsIE1hdGguZmxvb3Iodmlld0hlaWdodCAvIGNoaWxkSGVpZ2h0KSk7XG4gICAgbGV0IGVsU2Nyb2xsVG9wID0gdGhpcy5wYXJlbnRTY3JvbGwgaW5zdGFuY2VvZiBXaW5kb3dcbiAgICAgID8gKHdpbmRvdy5wYWdlWU9mZnNldCB8fCBkb2N1bWVudC5kb2N1bWVudEVsZW1lbnQuc2Nyb2xsVG9wIHx8IGRvY3VtZW50LmJvZHkuc2Nyb2xsVG9wIHx8IDApXG4gICAgICA6IGVsLnNjcm9sbFRvcDtcbiAgICBsZXQgc2Nyb2xsVG9wID0gTWF0aC5tYXgoMCwgZWxTY3JvbGxUb3ApO1xuICAgIGNvbnN0IHNjcm9sbEhlaWdodCA9IGNoaWxkSGVpZ2h0ICogaXRlbUNvdW50IC8gaXRlbXNQZXJSb3c7XG4gICAgaWYgKGl0ZW1zUGVyQ29sID09PSAxICYmIE1hdGguZmxvb3Ioc2Nyb2xsVG9wIC8gc2Nyb2xsSGVpZ2h0ICogaXRlbUNvdW50KSArIGl0ZW1zUGVyUm93QnlDYWxjID49IGl0ZW1Db3VudCkge1xuICAgICAgaXRlbXNQZXJSb3cgPSBpdGVtc1BlclJvd0J5Q2FsYztcbiAgICB9XG5cbiAgICBpZiAoc2Nyb2xsSGVpZ2h0ICE9PSB0aGlzLmxhc3RTY3JvbGxIZWlnaHQpIHtcbiAgICAgIHRoaXMucmVuZGVyZXIuc2V0U3R5bGUodGhpcy5zaGltRWxlbWVudFJlZi5uYXRpdmVFbGVtZW50LCAnaGVpZ2h0JywgYCR7c2Nyb2xsSGVpZ2h0fXB4YCk7XG4gICAgICB0aGlzLmxhc3RTY3JvbGxIZWlnaHQgPSBzY3JvbGxIZWlnaHQ7XG4gICAgfVxuXG4gICAgcmV0dXJuIHtcbiAgICAgIGl0ZW1Db3VudDogaXRlbUNvdW50LFxuICAgICAgdmlld1dpZHRoOiB2aWV3V2lkdGgsXG4gICAgICB2aWV3SGVpZ2h0OiB2aWV3SGVpZ2h0LFxuICAgICAgY2hpbGRXaWR0aDogY2hpbGRXaWR0aCxcbiAgICAgIGNoaWxkSGVpZ2h0OiBjaGlsZEhlaWdodCxcbiAgICAgIGl0ZW1zUGVyUm93OiBpdGVtc1BlclJvdyxcbiAgICAgIGl0ZW1zUGVyQ29sOiBpdGVtc1BlckNvbCxcbiAgICAgIGl0ZW1zUGVyUm93QnlDYWxjOiBpdGVtc1BlclJvd0J5Q2FsYyxcbiAgICAgIHNjcm9sbEhlaWdodCxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBjYWxjdWxhdGVJdGVtcygpIHtcbiAgICBOZ1pvbmUuYXNzZXJ0Tm90SW5Bbmd1bGFyWm9uZSgpO1xuICAgIGxldCBlbCA9IHRoaXMucGFyZW50U2Nyb2xsIGluc3RhbmNlb2YgV2luZG93ID8gZG9jdW1lbnQuYm9keSA6IHRoaXMucGFyZW50U2Nyb2xsIHx8IHRoaXMuZWxlbWVudC5uYXRpdmVFbGVtZW50O1xuXG4gICAgbGV0IGQgPSB0aGlzLmNhbGN1bGF0ZURpbWVuc2lvbnMoKTtcbiAgICBsZXQgaXRlbXMgPSB0aGlzLml0ZW1zIHx8IFtdO1xuICAgIGxldCBvZmZzZXRUb3AgPSB0aGlzLmdldEVsZW1lbnRzT2Zmc2V0KCk7XG4gICAgbGV0IGVsU2Nyb2xsVG9wID0gdGhpcy5wYXJlbnRTY3JvbGwgaW5zdGFuY2VvZiBXaW5kb3dcbiAgICAgID8gKHdpbmRvdy5wYWdlWU9mZnNldCB8fCBkb2N1bWVudC5kb2N1bWVudEVsZW1lbnQuc2Nyb2xsVG9wIHx8IGRvY3VtZW50LmJvZHkuc2Nyb2xsVG9wIHx8IDApXG4gICAgICA6IGVsLnNjcm9sbFRvcDtcblxuICAgIGlmIChlbFNjcm9sbFRvcCA+IGQuc2Nyb2xsSGVpZ2h0KSB7XG4gICAgICBlbFNjcm9sbFRvcCA9IGQuc2Nyb2xsSGVpZ2h0ICsgb2Zmc2V0VG9wO1xuICAgIH1cblxuICAgIGxldCBzY3JvbGxUb3AgPSBNYXRoLm1heCgwLCBlbFNjcm9sbFRvcCAtIG9mZnNldFRvcCk7XG5cbiAgICAvLyBPcHRpbWl6YXRpb246IGRvIG5vdCB1cGRhdGUgc3RhcnQgYW5kIGVuZCBpbmRleGVzIHVudGlsIHNjcm9sbCByZWFjaGVzIHRoZSBlbmQgb2YgbGlzdFxuICAgIC8vIGlmICh0aGlzLnByZXZpb3VzU3RhcnQgIT09IHVuZGVmaW5lZCAmJiB0aGlzLnByZXZpb3VzRW5kICE9PSB1bmRlZmluZWQpIHtcbiAgICAvLyAgIGxldCBBID0gc2Nyb2xsVG9wO1xuICAgIC8vICAgbGV0IEIgPSB0aGlzLmxhc3RUb3BQYWRkaW5nO1xuICAgIC8vICAgbGV0IEMgPSB0aGlzLmxhc3RUb3BQYWRkaW5nICsgKCh0aGlzLnByZXZpb3VzRW5kIC0gdGhpcy5wcmV2aW91c1N0YXJ0KSAqIGQuY2hpbGRIZWlnaHQpO1xuICAgIC8vICAgbGV0IEQgPSBzY3JvbGxUb3AgKyBkLnZpZXdIZWlnaHQ7XG4gICAgLy8gICBsZXQgSCA9IGQuY2hpbGRIZWlnaHQgKiAxO1xuICAgIC8vICAgaWYgKEEgLSBCID4gSCAmJiBDIC0gRCA+IEgpIHtcbiAgICAvLyAgICAgcmV0dXJuO1xuICAgIC8vICAgfVxuICAgIC8vIH1cblxuICAgIGxldCBpbmRleEJ5U2Nyb2xsVG9wID0gc2Nyb2xsVG9wIC8gZC5zY3JvbGxIZWlnaHQgKiBkLml0ZW1Db3VudCAvIGQuaXRlbXNQZXJSb3c7XG4gICAgbGV0IGVuZCA9IE1hdGgubWluKGQuaXRlbUNvdW50LCBNYXRoLmNlaWwoaW5kZXhCeVNjcm9sbFRvcCkgKiBkLml0ZW1zUGVyUm93ICsgZC5pdGVtc1BlclJvdyAqIChkLml0ZW1zUGVyQ29sICsgMSkpO1xuXG4gICAgbGV0IG1heFN0YXJ0RW5kID0gZW5kO1xuICAgIGNvbnN0IG1vZEVuZCA9IGVuZCAlIGQuaXRlbXNQZXJSb3c7XG4gICAgaWYgKG1vZEVuZCkge1xuICAgICAgbWF4U3RhcnRFbmQgPSBlbmQgKyBkLml0ZW1zUGVyUm93IC0gbW9kRW5kO1xuICAgIH1cbiAgICBsZXQgbWF4U3RhcnQgPSBNYXRoLm1heCgwLCBtYXhTdGFydEVuZCAtIGQuaXRlbXNQZXJDb2wgKiBkLml0ZW1zUGVyUm93IC0gZC5pdGVtc1BlclJvdyk7XG4gICAgbGV0IHN0YXJ0ID0gTWF0aC5taW4obWF4U3RhcnQsIE1hdGguZmxvb3IoaW5kZXhCeVNjcm9sbFRvcCkgKiBkLml0ZW1zUGVyUm93KTtcblxuICAgIGNvbnN0IHRvcFBhZGRpbmcgPSAoaXRlbXMgPT0gbnVsbCB8fCBpdGVtcy5sZW5ndGggPT09IDApID8gMCA6IChkLmNoaWxkSGVpZ2h0ICogTWF0aC5jZWlsKHN0YXJ0IC8gZC5pdGVtc1BlclJvdykgLSAoZC5jaGlsZEhlaWdodCAqIE1hdGgubWluKHN0YXJ0LCB0aGlzLmJ1ZmZlckFtb3VudCkpKTtcblxuICAgIGlmICh0b3BQYWRkaW5nICE9PSB0aGlzLmxhc3RUb3BQYWRkaW5nKSB7XG4gICAgICB0aGlzLnJlbmRlcmVyLnNldFN0eWxlKHRoaXMuY29udGVudEVsZW1lbnRSZWYubmF0aXZlRWxlbWVudCwgJ3RyYW5zZm9ybScsIGB0cmFuc2xhdGVZKCR7dG9wUGFkZGluZ31weClgKTtcbiAgICAgIHRoaXMucmVuZGVyZXIuc2V0U3R5bGUodGhpcy5jb250ZW50RWxlbWVudFJlZi5uYXRpdmVFbGVtZW50LCAnd2Via2l0VHJhbnNmb3JtJywgYHRyYW5zbGF0ZVkoJHt0b3BQYWRkaW5nfXB4KWApO1xuICAgICAgdGhpcy5sYXN0VG9wUGFkZGluZyA9IHRvcFBhZGRpbmc7XG4gICAgfVxuXG4gICAgc3RhcnQgPSAhaXNOYU4oc3RhcnQpID8gc3RhcnQgOiAtMTtcbiAgICBlbmQgPSAhaXNOYU4oZW5kKSA/IGVuZCA6IC0xO1xuICAgIHN0YXJ0IC09IHRoaXMuYnVmZmVyQW1vdW50O1xuICAgIHN0YXJ0ID0gTWF0aC5tYXgoMCwgc3RhcnQpO1xuICAgIGVuZCArPSB0aGlzLmJ1ZmZlckFtb3VudDtcbiAgICBlbmQgPSBNYXRoLm1pbihpdGVtcy5sZW5ndGgsIGVuZCk7XG4gICAgaWYgKHN0YXJ0ICE9PSB0aGlzLnByZXZpb3VzU3RhcnQgfHwgZW5kICE9PSB0aGlzLnByZXZpb3VzRW5kKSB7XG5cbiAgICAgIHRoaXMuem9uZS5ydW4oKCkgPT4ge1xuICAgICAgICAvLyB1cGRhdGUgdGhlIHNjcm9sbCBsaXN0XG4gICAgICAgIHRoaXMudmlld1BvcnRJdGVtcyA9IGl0ZW1zLnNsaWNlKHN0YXJ0LCBlbmQpO1xuICAgICAgICB0aGlzLnVwZGF0ZS5lbWl0KHRoaXMudmlld1BvcnRJdGVtcyk7XG5cbiAgICAgICAgLy8gZW1pdCAnc3RhcnQnIGV2ZW50XG4gICAgICAgIGlmIChzdGFydCAhPT0gdGhpcy5wcmV2aW91c1N0YXJ0ICYmIHRoaXMuc3RhcnR1cExvb3AgPT09IGZhbHNlKSB7XG4gICAgICAgICAgdGhpcy5zdGFydC5lbWl0KHsgc3RhcnQsIGVuZCB9KTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIGVtaXQgJ2VuZCcgZXZlbnRcbiAgICAgICAgaWYgKGVuZCAhPT0gdGhpcy5wcmV2aW91c0VuZCAmJiB0aGlzLnN0YXJ0dXBMb29wID09PSBmYWxzZSkge1xuICAgICAgICAgIHRoaXMuZW5kLmVtaXQoeyBzdGFydCwgZW5kIH0pO1xuICAgICAgICB9XG5cbiAgICAgICAgdGhpcy5wcmV2aW91c1N0YXJ0ID0gc3RhcnQ7XG4gICAgICAgIHRoaXMucHJldmlvdXNFbmQgPSBlbmQ7XG5cbiAgICAgICAgaWYgKHRoaXMuc3RhcnR1cExvb3AgPT09IHRydWUpIHtcbiAgICAgICAgICB0aGlzLnJlZnJlc2goKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLmNoYW5nZS5lbWl0KHsgc3RhcnQsIGVuZCB9KTtcbiAgICAgICAgfVxuICAgICAgfSk7XG5cbiAgICB9IGVsc2UgaWYgKHRoaXMuc3RhcnR1cExvb3AgPT09IHRydWUpIHtcbiAgICAgIHRoaXMuc3RhcnR1cExvb3AgPSBmYWxzZTtcbiAgICAgIHRoaXMucmVmcmVzaCgpO1xuICAgIH1cblxuICAgIGlmIChlbmQgPT09IGl0ZW1zLmxlbmd0aCkge1xuICAgICAgdmFyIGNvbnRlbnRIZWlnaHQgPSB0aGlzLmNvbnRlbnRFbGVtZW50UmVmLm5hdGl2ZUVsZW1lbnQub2Zmc2V0SGVpZ2h0O1xuICAgICAgdmFyIGRlbHRhID0gY29udGVudEhlaWdodCAtIChkLmNoaWxkSGVpZ2h0ICogKGVuZCAtIHN0YXJ0KSk7XG4gICAgICAvL2NvbnNvbGUubG9nKCdqa2RlbHRhJywgdGhpcy50b3BQYWRkaW5nLCBjb250ZW50SGVpZ2h0LCB0aGlzLnNjcm9sbEhlaWdodCArIGRlbHRhLCB0aGlzLnNjcm9sbEhlaWdodCwgZGVsdGEpO1xuICAgICAgaWYgKGRlbHRhICE9PSAwKSB7XG4gICAgICAgIHRoaXMucmVuZGVyZXIuc2V0U3R5bGUodGhpcy5zaGltRWxlbWVudFJlZi5uYXRpdmVFbGVtZW50LCAnaGVpZ2h0JywgYCR7dGhpcy5sYXN0U2Nyb2xsSGVpZ2h0ICsgZGVsdGF9cHhgKTtcbiAgICAgICAgdGhpcy5sYXN0U2Nyb2xsSGVpZ2h0ICs9IGRlbHRhO1xuICAgICAgfVxuICAgIH1cbiAgfVxufVxuXG5ATmdNb2R1bGUoe1xuICBleHBvcnRzOiBbVmlydHVhbFNjcm9sbENvbXBvbmVudF0sXG4gIGRlY2xhcmF0aW9uczogW1ZpcnR1YWxTY3JvbGxDb21wb25lbnRdXG59KVxuZXhwb3J0IGNsYXNzIFZpcnR1YWxTY3JvbGxNb2R1bGUgeyB9XG4iXX0=