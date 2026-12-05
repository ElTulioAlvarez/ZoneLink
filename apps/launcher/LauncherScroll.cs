using System.Diagnostics.CodeAnalysis;
using System.Drawing;
using System.Runtime.InteropServices;

namespace ZoneLink.Launcher;

// Owner-drawn scrollbar; value is measured in pixels for the page and lines for logs.
internal sealed class OliveScrollRail : Control
{
    private int total, page, value, step = 1, grab;
    private bool dragging, hover;
    internal event Action<int>? ValueRequested;
    internal OliveScrollRail()
    {
        Width = 17; TabStop = true; AccessibleName = "Desplazamiento vertical"; AccessibleRole = AccessibleRole.ScrollBar;
        SetStyle(ControlStyles.UserPaint | ControlStyles.AllPaintingInWmPaint | ControlStyles.OptimizedDoubleBuffer | ControlStyles.ResizeRedraw | ControlStyles.Selectable, true);
    }
    private int Max => Math.Max(0, total - page);
    internal void UpdateRange(int extent, int visible, int position, int smallStep)
    {
        total = Math.Max(0, extent); page = Math.Max(0, visible); value = Math.Clamp(position, 0, Max); step = Math.Max(1, smallStep); Invalidate();
    }
    private Rectangle Track => new(2, 2, Math.Max(1, Width - 4), Math.Max(1, Height - 4));
    private Rectangle Thumb
    {
        get
        {
            var t = Track;
            int h = total <= 0 ? t.Height : Math.Clamp((int)Math.Round((double)t.Height * page / total), Math.Min(t.Height, LauncherTheme.Px(this, 26)), t.Height);
            int offset = Max == 0 ? 0 : (int)Math.Round((double)(t.Height - h) * value / Max);
            return new(t.X, t.Y + offset, t.Width, h);
        }
    }
    private void Request(int v) => ValueRequested?.Invoke(Math.Clamp(v, 0, Max));
    protected override void OnPaint(PaintEventArgs e)
    {
        LauncherTheme.Frame(e.Graphics, ClientRectangle, LauncherTheme.Field, Focused ? LauncherTheme.Gold : LauncherTheme.Edge, true);
        if (Max == 0) return;
        var t = Thumb;
        LauncherTheme.Frame(e.Graphics, t, dragging ? LauncherTheme.Hover : hover ? LauncherTheme.Primary : LauncherTheme.Button, LauncherTheme.Highlight);
        using var p = new Pen(LauncherTheme.Green);
        for (int y = t.Top + t.Height / 2 - 3; y <= t.Top + t.Height / 2 + 3; y += 3)
            if (t.Width >= 6) e.Graphics.DrawLine(p, t.Left + 3, y, t.Right - 3, y);
    }
    protected override void OnMouseEnter(EventArgs e) { base.OnMouseEnter(e); hover = true; Invalidate(); }
    protected override void OnMouseLeave(EventArgs e) { base.OnMouseLeave(e); hover = false; Invalidate(); }
    protected override void OnMouseDown(MouseEventArgs e)
    {
        base.OnMouseDown(e); if (e.Button != MouseButtons.Left || Max == 0) return;
        Focus(); var t = Thumb;
        if (t.Contains(e.Location)) { dragging = true; grab = e.Y - t.Top; Capture = true; }
        else Request(value + (e.Y < t.Top ? -page : page));
        Invalidate();
    }
    protected override void OnMouseMove(MouseEventArgs e)
    {
        base.OnMouseMove(e); if (!dragging) return;
        var t = Track; int travel = t.Height - Thumb.Height;
        if (travel > 0) Request((int)Math.Round((double)(e.Y - grab - t.Top) * Max / travel));
    }
    protected override void OnMouseUp(MouseEventArgs e) { base.OnMouseUp(e); dragging = false; Capture = false; Invalidate(); }
    protected override void OnMouseCaptureChanged(EventArgs e) { base.OnMouseCaptureChanged(e); if (!Capture) { dragging = false; Invalidate(); } }
    protected override void OnMouseWheel(MouseEventArgs e) { base.OnMouseWheel(e); Request(value - Math.Sign(e.Delta) * step * 3); if (e is HandledMouseEventArgs h) h.Handled = true; }
    protected override bool IsInputKey(Keys keyData) => (keyData & Keys.KeyCode) is Keys.Up or Keys.Down or Keys.PageUp or Keys.PageDown or Keys.Home or Keys.End || base.IsInputKey(keyData);
    protected override void OnKeyDown(KeyEventArgs e)
    {
        int? n = e.KeyCode switch { Keys.Up => value - step, Keys.Down => value + step, Keys.PageUp => value - page, Keys.PageDown => value + page, Keys.Home => 0, Keys.End => Max, _ => null };
        if (n is int v) { Request(v); e.Handled = e.SuppressKeyPress = true; } else base.OnKeyDown(e);
    }
    protected override void OnGotFocus(EventArgs e) { base.OnGotFocus(e); Invalidate(); }
    protected override void OnLostFocus(EventArgs e) { base.OnLostFocus(e); Invalidate(); }
}

// No AutoScroll: a clipped content panel moves underneath an owner-drawn rail.
internal sealed class OliveScrollHost : UserControl
{
    private readonly Panel viewport = new() { Dock = DockStyle.Fill, BackColor = LauncherTheme.Background, Margin = Padding.Empty };
    private readonly OliveScrollRail rail = new() { Dock = DockStyle.Right };
    private readonly TableLayoutPanel content;
    private int offset;
    private bool adjusting;
    internal OliveScrollHost(TableLayoutPanel stack)
    {
        content = stack; Dock = DockStyle.Fill; Margin = Padding.Empty; BackColor = LauncherTheme.Background;
        Controls.Add(viewport); Controls.Add(rail); rail.BringToFront();
        content.Dock = DockStyle.None; content.Anchor = AnchorStyles.Top | AnchorStyles.Left; viewport.Controls.Add(content);
        rail.ValueRequested += SetOffset;
        viewport.SizeChanged += (_, _) => Reflow(); content.SizeChanged += (_, _) => Reflow();
        HandleCreated += (_, _) => Reflow();
        Hook(content); viewport.MouseWheel += Wheel;
    }
    private void Hook(Control control)
    {
        if (control is OliveLog) { control.Enter += (_, _) => Reveal(control); return; } // log has its own scroll domain
        control.MouseWheel += Wheel;
        control.Enter += (_, _) => Reveal(control);
        foreach (Control c in control.Controls) Hook(c);
        control.ControlAdded += (_, e) => { if (e.Control is { } added) Hook(added); };
    }
    private void Wheel(object? sender, MouseEventArgs e)
    {
        if (e is HandledMouseEventArgs h && h.Handled) return;
        if (e is HandledMouseEventArgs handled) handled.Handled = true;
        SetOffset(offset - (int)Math.Round(e.Delta / 120.0 * LauncherTheme.Px(this, 64)));
    }
    private void Reveal(Control c)
    {
        if (!IsHandleCreated || !c.IsHandleCreated || c == content || (c.HasChildren && c is not OliveLog) || (!c.CanSelect && c is not OliveLog)) return;
        var p = viewport.PointToClient(c.PointToScreen(Point.Empty));
        if (p.Y < 0) SetOffset(offset + p.Y - 4);
        else if (p.Y + c.Height > viewport.ClientSize.Height) SetOffset(offset + p.Y + c.Height - viewport.ClientSize.Height + 4);
    }
    private void Reflow()
    {
        if (adjusting || viewport.ClientSize.Width < 20) return;
        adjusting = true;
        try
        {
            int w = Math.Max(1, viewport.ClientSize.Width - LauncherTheme.Px(this, 7));
            if (content.MaximumSize.Width != w)
            {
                content.MinimumSize = Size.Empty; content.MaximumSize = new Size(w, 0);
                content.MinimumSize = new Size(w, 0); content.Width = w;
                content.PerformLayout();
            }
            SetOffset(offset);
        }
        finally { adjusting = false; }
    }
    private void SetOffset(int value)
    {
        offset = Math.Clamp(value, 0, Math.Max(0, content.Height - viewport.ClientSize.Height));
        content.Location = new Point(0, -offset);
        rail.UpdateRange(content.Height, viewport.ClientSize.Height, offset, LauncherTheme.Px(this, 20));
    }
}

// Native edit control keeps selection, Ctrl+C and accessible text, but its native
// scrollbar is removed. The owner-drawn rail drives the edit's visual line index.
internal sealed class OliveLog : UserControl
{
    private sealed class Edit : TextBox
    {
        internal Action? Scrolled;
        internal Action<int>? WheelScroll;
        protected override void WndProc(ref Message m)
        {
            if (m.Msg == 0x020A && WheelScroll is { } wheel)
            { wheel(unchecked((short)((m.WParam.ToInt64() >> 16) & 0xffff))); m.Result = IntPtr.Zero; return; }
            base.WndProc(ref m);
            if (m.Msg is 0x0115 or 0x0101 or 0x0202 or 0x0005 or 0x0215) Scrolled?.Invoke();
        }
        protected override void OnMouseWheel(MouseEventArgs e)
        { base.OnMouseWheel(e); if (e is HandledMouseEventArgs h) h.Handled = true; Scrolled?.Invoke(); }
    }
    private readonly Edit edit = new() { Multiline = true, ReadOnly = true, WordWrap = true, ScrollBars = ScrollBars.None, BorderStyle = BorderStyle.None, Dock = DockStyle.Fill, BackColor = LauncherTheme.Field, ForeColor = LauncherTheme.Muted, Font = new Font("Consolas", 9f) };
    private readonly OliveScrollRail rail = new() { Dock = DockStyle.Right };
    private bool syncing;
    private const int GetFirstLine = 0x00CE, GetLineCount = 0x00BA, LineScroll = 0x00B6;
    internal OliveLog()
    {
        Dock = DockStyle.Fill; Height = 124; MinimumSize = new Size(0, 110); BackColor = LauncherTheme.Field; Padding = new Padding(5); Margin = new Padding(0, 4, 0, 4);
        Controls.Add(edit); Controls.Add(rail); rail.BringToFront();
        edit.AccessibleName = "Registro de diagnóstico";
        edit.Scrolled = Sync; edit.WheelScroll = delta => ScrollTo(Math.Clamp(First - (int)Math.Round(delta / 120.0 * 3), 0, Math.Max(0, Count - Page))); edit.TextChanged += (_, _) => Sync(); edit.FontChanged += (_, _) => Sync(); edit.HandleCreated += (_, _) => Sync();
        rail.ValueRequested += ScrollTo;
    }
    public override Size GetPreferredSize(Size proposedSize) => new Size(LauncherTheme.Px(this, 160), LauncherTheme.Px(this, 124));
    [AllowNull]
    public override string Text { get => edit is null ? base.Text : edit.Text; set { if (edit is null) base.Text = value ?? string.Empty; else { edit.Text = value ?? string.Empty; Sync(); } } }
    internal int TextLength => edit.TextLength;
    internal void Clear() { edit.Clear(); Sync(); }
    private int First => edit.IsHandleCreated ? (int)SendMessage(edit.Handle, GetFirstLine, IntPtr.Zero, IntPtr.Zero) : 0;
    private int Count => edit.IsHandleCreated ? Math.Max(1, (int)SendMessage(edit.Handle, GetLineCount, IntPtr.Zero, IntPtr.Zero)) : 1;
    private int Page => Math.Max(1, edit.ClientSize.Height / Math.Max(1, edit.Font.Height));
    internal void AppendText(string text)
    {
        int first = First, max = Math.Max(0, Count - Page); bool follow = first >= max - 1;
        int selection = edit.SelectionStart, length = edit.SelectionLength;
        edit.AppendText(text);
        if (follow) { edit.SelectionStart = edit.TextLength; edit.SelectionLength = 0; edit.ScrollToCaret(); }
        else { edit.Select(Math.Min(selection, edit.TextLength), Math.Min(length, Math.Max(0, edit.TextLength - selection))); ScrollTo(first); }
        Sync();
    }
    private void ScrollTo(int line)
    {
        if (!edit.IsHandleCreated) return;
        SendMessage(edit.Handle, LineScroll, IntPtr.Zero, (IntPtr)(line - First)); Sync();
    }
    private void Sync()
    {
        if (syncing || !edit.IsHandleCreated || IsDisposed) return;
        syncing = true; try { rail.UpdateRange(Count, Page, First, 1); } finally { syncing = false; }
    }
    protected override void OnPaint(PaintEventArgs e)
    {
        base.OnPaint(e); if (Width > 2 && Height > 2) { using var p = new Pen(LauncherTheme.Edge); e.Graphics.DrawRectangle(p, 0, 0, Width - 1, Height - 1); }
    }
    [DllImport("user32.dll", CharSet = CharSet.Auto)] private static extern IntPtr SendMessage(IntPtr hwnd, int msg, IntPtr wParam, IntPtr lParam);
}
