(function(root, factory){
  if (typeof exports === 'object' && typeof module === 'object') module.exports = factory();
  else if (typeof define === 'function' && define.amd) define([], factory);
  else if (typeof exports === 'object') exports.FitAddon = factory();
  else root.FitAddon = factory();
})(typeof self !== 'undefined' ? self : this, function(){
  'use strict';
  class FitAddon {
    activate(terminal){ this._terminal = terminal; }
    dispose(){ this._terminal = null; }
    fit(){
      const dims = this.proposeDimensions();
      if (!dims || !this._terminal || isNaN(dims.cols) || isNaN(dims.rows)) return;
      if (this._terminal.rows === dims.rows && this._terminal.cols === dims.cols) return;
      const core = this._terminal._core;
      try {
        if (core && core._renderService && core._renderService.clear) core._renderService.clear();
      } catch(e){}
      this._terminal.resize(dims.cols, dims.rows);
    }
    proposeDimensions(){
      const term = this._terminal;
      if (!term || !term.element || !term.element.parentElement) return;
      const core = term._core;
      const renderDims = core && core._renderService && core._renderService.dimensions;
      const cssDims = renderDims && renderDims.css;
      const cell = cssDims && cssDims.cell;
      if (!cell || !cell.width || !cell.height) return;
      const scrollbarWidth = term.options.scrollback === 0 ? 0 : ((core.viewport && core.viewport.scrollBarWidth) || 0);
      const parent = term.element.parentElement;
      const ps = window.getComputedStyle(parent);
      const ts = window.getComputedStyle(term.element);
      const px = (v)=>{ const n = parseFloat(v); return isFinite(n) ? n : 0; };
      let width = px(ps.getPropertyValue('width'));
      let height = px(ps.getPropertyValue('height'));
      const pPadX = px(ps.paddingLeft) + px(ps.paddingRight);
      const pPadY = px(ps.paddingTop) + px(ps.paddingBottom);
      const pBorderX = px(ps.borderLeftWidth) + px(ps.borderRightWidth);
      const pBorderY = px(ps.borderTopWidth) + px(ps.borderBottomWidth);
      const box = String(ps.boxSizing || 'content-box').trim();
      if (box === 'border-box'){
        width -= pPadX + pBorderX;
        height -= pPadY + pBorderY;
      } else if (box === 'padding-box'){
        width -= pBorderX;
        height -= pBorderY;
      }
      const tPadX = px(ts.paddingLeft) + px(ts.paddingRight);
      const tPadY = px(ts.paddingTop) + px(ts.paddingBottom);
      const availW = width - tPadX - Math.max(0, scrollbarWidth);
      const availH = height - tPadY;
      if (availW <= 0 || availH <= 0) return;
      return {
        cols: Math.max(2, Math.floor(availW / cell.width)),
        rows: Math.max(1, Math.floor(availH / cell.height))
      };
    }
  }
  return { FitAddon };
});