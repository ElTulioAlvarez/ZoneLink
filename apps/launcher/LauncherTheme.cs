using System.ComponentModel;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Runtime.InteropServices;

namespace ZoneLink.Launcher;

internal static class LauncherTheme
{
    internal static readonly Color Background = Color.FromArgb(17, 23, 15);
    internal static readonly Color Panel = Color.FromArgb(33, 43, 28);
    internal static readonly Color Field = Color.FromArgb(19, 27, 17);
    internal static readonly Color Ink = Color.FromArgb(223, 232, 202);
    internal static readonly Color Muted = Color.FromArgb(166, 184, 145);
    internal static readonly Color DisabledInk = Color.FromArgb(135, 148, 121);
    internal static readonly Color Green = Color.FromArgb(182, 211, 132);
    internal static readonly Color Gold = Color.FromArgb(225, 196, 119);
    internal static readonly Color Edge = Color.FromArgb(87, 106, 66);
    internal static readonly Color Highlight = Color.FromArgb(125, 148, 92);
    internal static readonly Color Shadow = Color.FromArgb(10, 15, 8);
    internal static readonly Color Button = Color.FromArgb(43, 56, 34);
    internal static readonly Color Primary = Color.FromArgb(71, 94, 46);
    internal static readonly Color Hover = Color.FromArgb(83, 106, 55);
    internal static readonly Color Pressed = Color.FromArgb(28, 39, 23);
    internal static readonly Color Disabled = Color.FromArgb(31, 40, 27);
    internal static int Px(Control c, int n) => Math.Max(1, (int)Math.Round(n * c.DeviceDpi / 96.0));
    internal static void Frame(Graphics g, Rectangle r, Color fill, Color edge, bool inset = false)
    {
        if (r.Width < 3 || r.Height < 3) return;
        using var b = new SolidBrush(fill); g.FillRectangle(b, r);
        using var outer = new Pen(edge); g.DrawRectangle(outer, r.X, r.Y, r.Width - 1, r.Height - 1);
        using var light = new Pen(inset ? Shadow : Highlight);
        using var dark = new Pen(inset ? Edge : Shadow);
        int l = r.Left + 1, t = r.Top + 1, rr = r.Right - 2, bb = r.Bottom - 2;
        g.DrawLine(light, l, bb, l, t); g.DrawLine(light, l, t, rr, t);
        g.DrawLine(dark, rr, t, rr, bb); g.DrawLine(dark, rr, bb, l, bb);
    }
    internal static void TryDarkCaption(Form form)
    {
        if (!OperatingSystem.IsWindowsVersionAtLeast(10, 0, 17763)) return;
        try
        {
            int dark = 1;
            if (DwmSetWindowAttribute(form.Handle, 20, ref dark, 4) != 0)
                DwmSetWindowAttribute(form.Handle, 19, ref dark, 4);
            if (OperatingSystem.IsWindowsVersionAtLeast(10, 0, 22000))
            {
                int bg = ColorTranslator.ToWin32(Background), fg = ColorTranslator.ToWin32(Ink), edge = ColorTranslator.ToWin32(Edge);
                DwmSetWindowAttribute(form.Handle, 35, ref bg, 4);
                DwmSetWindowAttribute(form.Handle, 36, ref fg, 4);
                DwmSetWindowAttribute(form.Handle, 34, ref edge, 4);
            }
        }
        catch (DllNotFoundException) { }
        catch (EntryPointNotFoundException) { }
    }
    [DllImport("dwmapi.dll")] private static extern int DwmSetWindowAttribute(IntPtr hwnd, int attr, ref int value, int size);
}

internal sealed class BevelTable : TableLayoutPanel
{
    internal BevelTable() { DoubleBuffered = true; }
    protected override void OnPaint(PaintEventArgs e)
    {
        base.OnPaint(e);
        var r = ClientRectangle;
        if (r.Width < 4 || r.Height < 4) return;
        // Border only: the table owns its normal background and child layout.
        using var edge = new Pen(LauncherTheme.Edge);
        using var hi = new Pen(LauncherTheme.Highlight);
        using var low = new Pen(LauncherTheme.Shadow);
        e.Graphics.DrawRectangle(edge, 0, 0, r.Width - 1, r.Height - 1);
        e.Graphics.DrawLine(hi, 1, 1, r.Width - 2, 1);
        e.Graphics.DrawLine(hi, 1, 1, 1, r.Height - 2);
        e.Graphics.DrawLine(low, 1, r.Height - 2, r.Width - 2, r.Height - 2);
        e.Graphics.DrawLine(low, r.Width - 2, 1, r.Width - 2, r.Height - 2);
    }
}

internal class OliveButton : Button
{
    private bool hover, down;
    [DefaultValue(false)]
    internal bool Primary { get; set; }
    [DefaultValue(false)]
    internal bool Arrow { get; set; }
    internal OliveButton()
    {
        FlatStyle = FlatStyle.Flat; UseVisualStyleBackColor = false;
        FlatAppearance.BorderSize = 0; ForeColor = LauncherTheme.Ink;
        Cursor = Cursors.Hand;
        SetStyle(ControlStyles.UserPaint | ControlStyles.AllPaintingInWmPaint | ControlStyles.OptimizedDoubleBuffer | ControlStyles.ResizeRedraw, true);
    }
    protected override void OnMouseEnter(EventArgs e) { base.OnMouseEnter(e); hover = true; Invalidate(); }
    protected override void OnMouseLeave(EventArgs e) { base.OnMouseLeave(e); hover = false; down = false; Invalidate(); }
    protected override void OnMouseDown(MouseEventArgs e) { base.OnMouseDown(e); if (e.Button == MouseButtons.Left) down = true; Invalidate(); }
    protected override void OnMouseUp(MouseEventArgs e) { base.OnMouseUp(e); down = false; Invalidate(); }
    protected override void OnMouseCaptureChanged(EventArgs e) { base.OnMouseCaptureChanged(e); if (!Capture) { down = false; Invalidate(); } }
    protected override void OnEnabledChanged(EventArgs e) { base.OnEnabledChanged(e); down = hover = false; Invalidate(); }
    protected override void OnGotFocus(EventArgs e) { base.OnGotFocus(e); Invalidate(); }
    protected override void OnLostFocus(EventArgs e) { base.OnLostFocus(e); Invalidate(); }
    protected override void OnKeyDown(KeyEventArgs e) { base.OnKeyDown(e); if (e.KeyCode == Keys.Space) { down = true; Invalidate(); } }
    protected override void OnKeyUp(KeyEventArgs e) { base.OnKeyUp(e); down = false; Invalidate(); }
    protected override void OnPaint(PaintEventArgs e)
    {
        var g = e.Graphics; var r = ClientRectangle;
        Color fill = !Enabled ? LauncherTheme.Disabled : down ? LauncherTheme.Pressed : hover ? LauncherTheme.Hover : Primary ? LauncherTheme.Primary : Arrow ? LauncherTheme.Field : LauncherTheme.Button;
        LauncherTheme.Frame(g, r, fill, Focused && Enabled ? LauncherTheme.Gold : LauncherTheme.Edge, down || Arrow);
        var text = Rectangle.Inflate(r, -LauncherTheme.Px(this, 9), -2);
        if (Arrow)
        {
            int w = LauncherTheme.Px(this, 28), x = r.Right - w;
            text.Width = Math.Max(0, text.Width - w);
            using var p = new Pen(Enabled ? LauncherTheme.Green : LauncherTheme.DisabledInk, LauncherTheme.Px(this, 1));
            g.DrawLine(p, x, 4, x, r.Bottom - 5);
            int cx = x + w / 2, cy = r.Height / 2, d = LauncherTheme.Px(this, 4);
            g.DrawLines(p, new[] { new Point(cx - d, cy - d / 2), new Point(cx, cy + d / 2 + 1), new Point(cx + d, cy - d / 2) });
        }
        TextRenderer.DrawText(g, Text, Font, text, Enabled ? LauncherTheme.Ink : LauncherTheme.DisabledInk,
            TextFormatFlags.SingleLine | TextFormatFlags.VerticalCenter | TextFormatFlags.EndEllipsis | TextFormatFlags.NoPrefix | (Arrow ? TextFormatFlags.Left : TextFormatFlags.HorizontalCenter));
        if (Focused && ShowFocusCues && Enabled && r.Width > 8 && r.Height > 8)
        { using var p = new Pen(LauncherTheme.Gold) { DashStyle = DashStyle.Dot }; g.DrawRectangle(p, 3, 3, r.Width - 7, r.Height - 7); }
    }
}

internal sealed class OliveCheck : CheckBox
{
    internal OliveCheck() { SetStyle(ControlStyles.UserPaint | ControlStyles.AllPaintingInWmPaint | ControlStyles.OptimizedDoubleBuffer | ControlStyles.ResizeRedraw, true); Cursor = Cursors.Hand; }
    protected override void OnPaint(PaintEventArgs e)
    {
        var g = e.Graphics; g.Clear(Parent?.BackColor ?? LauncherTheme.Panel);
        int s = LauncherTheme.Px(this, 15), gap = LauncherTheme.Px(this, 7);
        var r = new Rectangle(1, (Height - s) / 2, s, s);
        LauncherTheme.Frame(g, r, Checked && Enabled ? LauncherTheme.Primary : LauncherTheme.Field, Enabled ? LauncherTheme.Edge : LauncherTheme.DisabledInk, true);
        if (Checked)
        {
            using var p = new Pen(Enabled ? LauncherTheme.Green : LauncherTheme.DisabledInk, LauncherTheme.Px(this, 2)) { StartCap = LineCap.Round, EndCap = LineCap.Round };
            g.DrawLines(p, new[] { new Point(r.Left + s / 4, r.Top + s / 2), new Point(r.Left + s * 2 / 5, r.Top + s * 3 / 4), new Point(r.Left + s * 4 / 5, r.Top + s / 4) });
        }
        var text = new Rectangle(s + gap, 0, Math.Max(0, Width - s - gap), Height);
        TextRenderer.DrawText(g, Text, Font, text, Enabled ? LauncherTheme.Ink : LauncherTheme.DisabledInk, TextFormatFlags.Left | TextFormatFlags.VerticalCenter | TextFormatFlags.SingleLine | TextFormatFlags.NoPrefix);
        if (Focused && ShowFocusCues && Enabled) { using var p = new Pen(LauncherTheme.Gold) { DashStyle = DashStyle.Dot }; g.DrawRectangle(p, 0, 0, Math.Max(0, Width - 1), Math.Max(0, Height - 1)); }
    }
    public override Size GetPreferredSize(Size proposedSize)
    {
        var size = base.GetPreferredSize(proposedSize);
        return new Size(size.Width + LauncherTheme.Px(this, 10), Math.Max(size.Height, LauncherTheme.Px(this, 23)));
    }
    protected override void OnCheckedChanged(EventArgs e) { base.OnCheckedChanged(e); Invalidate(); }
    protected override void OnEnabledChanged(EventArgs e) { base.OnEnabledChanged(e); Invalidate(); }
}

internal sealed class OliveMenuColors : ProfessionalColorTable
{
    internal OliveMenuColors() { UseSystemColors = false; }
    public override Color ToolStripDropDownBackground => LauncherTheme.Field;
    public override Color MenuBorder => LauncherTheme.Edge;
    public override Color MenuItemBorder => LauncherTheme.Highlight;
    public override Color MenuItemSelected => LauncherTheme.Primary;
    public override Color MenuItemSelectedGradientBegin => LauncherTheme.Primary;
    public override Color MenuItemSelectedGradientEnd => LauncherTheme.Primary;
    public override Color ImageMarginGradientBegin => LauncherTheme.Field;
    public override Color ImageMarginGradientMiddle => LauncherTheme.Field;
    public override Color ImageMarginGradientEnd => LauncherTheme.Field;
    public override Color SeparatorDark => LauncherTheme.Edge;
    public override Color SeparatorLight => LauncherTheme.Shadow;
}

internal sealed class OliveMenuRenderer : ToolStripProfessionalRenderer
{
    internal OliveMenuRenderer() : base(new OliveMenuColors()) { RoundedEdges = false; }
    protected override void OnRenderItemText(ToolStripItemTextRenderEventArgs e)
    { e.TextColor = e.Item.Enabled ? LauncherTheme.Ink : LauncherTheme.DisabledInk; base.OnRenderItemText(e); }
    protected override void OnRenderArrow(ToolStripArrowRenderEventArgs e)
    { e.ArrowColor = LauncherTheme.Green; base.OnRenderArrow(e); }
}

// A keyboard-accessible button + themed native menu avoids the unpaintable ComboBox popup.
internal sealed class AdapterPicker : OliveButton
{
    private LanCandidate? selected;
    private readonly ContextMenuStrip menu = new() { ShowImageMargin = false, ShowCheckMargin = false, Renderer = new OliveMenuRenderer(), BackColor = LauncherTheme.Field, ForeColor = LauncherTheme.Ink };
    [DesignerSerializationVisibility(DesignerSerializationVisibility.Hidden)]
    internal List<LanCandidate> Items { get; } = new();
    [DesignerSerializationVisibility(DesignerSerializationVisibility.Hidden)]
    internal LanCandidate? SelectedItem { get => selected; set { selected = value; Text = value?.ToString() ?? "Sin interfaz IPv4 privada"; Invalidate(); } }
    internal AdapterPicker()
    {
        Arrow = true; Text = "Sin interfaz IPv4 privada"; AccessibleName = "Adaptador de red";
        Anchor = AnchorStyles.Left | AnchorStyles.Right; Height = 34; Margin = new Padding(0, 3, 6, 3);
    }
    protected override void OnClick(EventArgs e)
    {
        base.OnClick(e);
        if (!Enabled || Items.Count == 0) return;
        if (menu.Visible) { menu.Close(); return; }
        foreach (ToolStripItem old in menu.Items.Cast<ToolStripItem>().ToArray()) { menu.Items.Remove(old); old.Dispose(); }
        menu.Font = Font;
        foreach (var n in Items)
        {
            var entry = new ToolStripMenuItem((Equals(n, selected) ? "●  " : "    ") + n) { ForeColor = LauncherTheme.Ink, BackColor = LauncherTheme.Field, AutoSize = false, Width = Math.Max(Width - 4, LauncherTheme.Px(this, 200)), Height = LauncherTheme.Px(this, 30) };
            entry.Click += (_, _) => SelectedItem = n;
            menu.Items.Add(entry);
        }
        menu.Show(this, new Point(0, Height), ToolStripDropDownDirection.BelowRight);
    }
    protected override bool IsInputKey(Keys keyData) => (keyData & Keys.KeyCode) is Keys.Down or Keys.F4 || base.IsInputKey(keyData);
    protected override void OnKeyDown(KeyEventArgs e)
    {
        if ((e.KeyCode == Keys.Down || e.KeyCode == Keys.F4) && Enabled) { OnClick(EventArgs.Empty); e.Handled = e.SuppressKeyPress = true; return; }
        base.OnKeyDown(e);
    }
    protected override void Dispose(bool disposing) { if (disposing) menu.Dispose(); base.Dispose(disposing); }
}
