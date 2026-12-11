import * as i0 from '@angular/core';
import { EventEmitter, NgZone, ElementRef, Component, Input, Output, ViewChild, ContentChild, NgModule } from '@angular/core';
import $ from 'jquery';

const SCROLL_INTO_ANIM_DURATION = 400;
class VirtualScrollComponent {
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
class VirtualScrollModule {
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

/**
 * Generated bundle index. Do not edit.
 */

export { VirtualScrollComponent, VirtualScrollModule };
//# sourceMappingURL=angular2-virtual-scroll.mjs.map
