using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.IO;
using System.IO.Compression;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Text;
using System.Windows.Forms;
using Microsoft.Win32;

namespace GeminiYemaoCursorSetup
{
    internal static class Native
    {
        [DllImport("user32.dll", SetLastError = true)]
        public static extern bool SystemParametersInfo(uint uiAction, uint uiParam, IntPtr pvParam, uint fWinIni);

        [DllImport("user32.dll")]
        public static extern bool SetProcessDPIAware();

        public const uint SPI_SETCURSORS = 0x0057;
        public const uint SPIF_UPDATEINIFILE = 0x01;
        public const uint SPIF_SENDCHANGE = 0x02;
    }

    internal class RoundedButton : Button
    {
        public Color BaseColor { get; set; }
        public Color HoverColor { get; set; }
        public Color BorderColor { get; set; }
        public int Radius { get; set; }
        private bool _hover;

        public RoundedButton()
        {
            FlatStyle = FlatStyle.Flat;
            FlatAppearance.BorderSize = 0;
            Cursor = Cursors.Hand;
            Radius = 10;
            DoubleBuffered = true;
            SetStyle(ControlStyles.AllPaintingInWmPaint | ControlStyles.UserPaint | ControlStyles.OptimizedDoubleBuffer, true);
        }

        protected override void OnMouseEnter(EventArgs e) { _hover = true; Invalidate(); base.OnMouseEnter(e); }
        protected override void OnMouseLeave(EventArgs e) { _hover = false; Invalidate(); base.OnMouseLeave(e); }

        private static GraphicsPath MakeRoundRect(Rectangle r, int rad)
        {
            int d = rad * 2;
            var path = new GraphicsPath();
            path.AddArc(r.X, r.Y, d, d, 180, 90);
            path.AddArc(r.Right - d, r.Y, d, d, 270, 90);
            path.AddArc(r.Right - d, r.Bottom - d, d, d, 0, 90);
            path.AddArc(r.X, r.Bottom - d, d, d, 90, 90);
            path.CloseFigure();
            return path;
        }

        protected override void OnPaint(PaintEventArgs e)
        {
            var g = e.Graphics;
            g.SmoothingMode = SmoothingMode.AntiAlias;
            g.Clear(Parent != null ? Parent.BackColor : Color.FromArgb(32, 23, 32));
            var rect = new Rectangle(1, 1, Width - 3, Height - 3);
            using (var path = MakeRoundRect(rect, Radius))
            using (var fill = new SolidBrush(_hover ? HoverColor : BaseColor))
            using (var pen = new Pen(BorderColor, 1.2f))
            {
                g.FillPath(fill, path);
                g.DrawPath(pen, path);
            }
            TextRenderer.DrawText(g, Text, Font, rect, ForeColor,
                TextFormatFlags.HorizontalCenter | TextFormatFlags.VerticalCenter | TextFormatFlags.EndEllipsis);
        }
    }

    internal class MainForm : Form
    {
        private static readonly string[] RegKeys = new[]
        {
            "Arrow", "Help", "AppStarting", "Wait", "Crosshair",
            "IBeam", "NWPen", "No", "SizeNS", "SizeWE",
            "SizeNWSE", "SizeNESW", "SizeAll", "UpArrow", "Hand",
            "Pin", "Person"
        };

        private static readonly string[] AniFiles = new[]
        {
            "01_normal.ani", "05_help.ani", "04_working.ani", "03_busy.ani", "08_precision.ani",
            "07_text.ani", "09_handwriting.ani", "06_unavailable.ani", "11_resize_v.ani", "12_resize_h.ani",
            "13_resize_d1.ani", "14_resize_d2.ani", "10_move.ani", "15_alternate.ani", "02_link.ani",
            "16_location.ani", "17_person.ani"
        };

        private readonly string _installRoot;
        private readonly string _backupFile;
        private readonly List<Bitmap> _previewFrames = new List<Bitmap>();
        private int _frameIdx = 0;
        private PictureBox _picPreview;
        private Label _lblStatus;
        private Panel _statusPanel;
        private Timer _animTimer;

        public MainForm()
        {
            _installRoot = Path.Combine(
                Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                "GeminiYemao_IllustratedCursors"
            );
            _backupFile = Path.Combine(_installRoot, "backup_cursors.ini");

            Text = "Gemini Yemao · 精细插画动态指针 一键安装器";
            ClientSize = new Size(496, 472);
            FormBorderStyle = FormBorderStyle.FixedSingle;
            MaximizeBox = false;
            StartPosition = FormStartPosition.CenterScreen;
            BackColor = Color.FromArgb(32, 23, 32);
            ForeColor = Color.FromArgb(238, 236, 255);
            Font = new Font("Microsoft YaHei UI", 9.5f);

            try { Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath); } catch { }

            LoadPreviewFrames();
            BuildUI();

            _animTimer = new Timer { Interval = 140 };
            _animTimer.Tick += (s, e) =>
            {
                if (_previewFrames.Count == 0) return;
                _frameIdx = (_frameIdx + 1) % _previewFrames.Count;
                _picPreview.Image = _previewFrames[_frameIdx];
            };
            _animTimer.Start();
        }

        private void LoadPreviewFrames()
        {
            try
            {
                using (var stream = Assembly.GetExecutingAssembly().GetManifestResourceStream("payload.zip"))
                {
                    if (stream == null) return;
                    using (var zip = new ZipArchive(stream, ZipArchiveMode.Read))
                    {
                        for (int i = 0; i < 8; i++)
                        {
                            var entry = zip.GetEntry("preview/01_normal_f" + i + ".png");
                            if (entry == null) continue;
                            using (var es = entry.Open())
                            using (var ms = new MemoryStream())
                            {
                                es.CopyTo(ms);
                                ms.Position = 0;
                                using (var raw = new Bitmap(ms))
                                {
                                    var bmp = new Bitmap(96, 96);
                                    using (var g = Graphics.FromImage(bmp))
                                    {
                                        g.InterpolationMode = InterpolationMode.NearestNeighbor;
                                        g.PixelOffsetMode = PixelOffsetMode.Half;
                                        g.Clear(Color.Transparent);
                                        g.DrawImage(raw, 0, 0, 96, 96);
                                    }
                                    _previewFrames.Add(bmp);
                                }
                            }
                        }
                    }
                }
            }
            catch { }
        }

        private void BuildUI()
        {
            var header = new Panel
            {
                Location = new Point(22, 18),
                Size = new Size(452, 122),
                BackColor = Color.FromArgb(47, 31, 44)
            };
            header.Paint += (s, e) =>
            {
                using (var pen = new Pen(Color.FromArgb(106, 65, 81), 1))
                    e.Graphics.DrawRectangle(pen, 0, 0, header.Width - 1, header.Height - 1);
            };
            Controls.Add(header);

            _picPreview = new PictureBox
            {
                Location = new Point(14, 13),
                Size = new Size(96, 96),
                SizeMode = PictureBoxSizeMode.CenterImage,
                BackColor = Color.FromArgb(65, 40, 54)
            };
            if (_previewFrames.Count > 0) _picPreview.Image = _previewFrames[0];
            header.Controls.Add(_picPreview);

            var lblTitle = new Label
            {
                Text = "✦ Gemini Yemao · 精细插画动态指针",
                Location = new Point(124, 14),
                Size = new Size(318, 26),
                Font = new Font("Microsoft YaHei UI", 12.2f, FontStyle.Bold),
                ForeColor = Color.FromArgb(255, 225, 226)
            };
            header.Controls.Add(lblTitle);

            var lblSub = new Label
            {
                Text = "17 个系统槽位 + 抓手素材 · 32/48/64 px\n" +
                       "点击下方按钮立即生效，无需重启或管理员权限\n" +
                       "首次安装自动备份原指针，随时可一键还原",
                Location = new Point(124, 46),
                Size = new Size(318, 66),
                Font = new Font("Microsoft YaHei UI", 8.8f),
                ForeColor = Color.FromArgb(232, 187, 197)
            };
            header.Controls.Add(lblSub);

            var btn64 = new RoundedButton
            {
                Text = "✦ 一键安装 64×64 精细高清版（推荐 2K/4K 大屏）",
                Location = new Point(22, 158),
                Size = new Size(452, 46),
                Font = new Font("Microsoft YaHei UI", 10f, FontStyle.Bold),
                ForeColor = Color.White,
                BaseColor = Color.FromArgb(142, 57, 92),
                HoverColor = Color.FromArgb(160, 66, 104),
                BorderColor = Color.FromArgb(239, 163, 184)
            };
            btn64.Click += (s, e) => InstallSize(64);
            Controls.Add(btn64);

            var btn48 = new RoundedButton
            {
                Text = "★ 一键安装 48×48 精致均衡版（推荐 1080P 日常）",
                Location = new Point(22, 214),
                Size = new Size(452, 46),
                Font = new Font("Microsoft YaHei UI", 10f, FontStyle.Bold),
                ForeColor = Color.White,
                BaseColor = Color.FromArgb(118, 59, 87),
                HoverColor = Color.FromArgb(146, 70, 105),
                BorderColor = Color.FromArgb(226, 146, 176)
            };
            btn48.Click += (s, e) => InstallSize(48);
            Controls.Add(btn48);

            var btn32 = new RoundedButton
            {
                Text = "☆ 一键安装 32×32 经典小巧版（系统默认尺寸）",
                Location = new Point(22, 270),
                Size = new Size(452, 44),
                Font = new Font("Microsoft YaHei UI", 9.8f, FontStyle.Bold),
                ForeColor = Color.FromArgb(236, 236, 252),
                BaseColor = Color.FromArgb(74, 45, 66),
                HoverColor = Color.FromArgb(96, 55, 79),
                BorderColor = Color.FromArgb(106, 98, 166)
            };
            btn32.Click += (s, e) => InstallSize(32);
            Controls.Add(btn32);

            var btnRestore = new RoundedButton
            {
                Text = "↩ 还原安装前的旧指针",
                Location = new Point(22, 326),
                Size = new Size(220, 40),
                Font = new Font("Microsoft YaHei UI", 9.2f),
                ForeColor = Color.FromArgb(220, 224, 248),
                BaseColor = Color.FromArgb(52, 35, 50),
                HoverColor = Color.FromArgb(77, 47, 68),
                BorderColor = Color.FromArgb(78, 74, 126)
            };
            btnRestore.Click += (s, e) => RestoreBackup();
            Controls.Add(btnRestore);

            var btnDefault = new RoundedButton
            {
                Text = "🔄 恢复 Windows 默认",
                Location = new Point(254, 326),
                Size = new Size(220, 40),
                Font = new Font("Microsoft YaHei UI", 9.2f),
                ForeColor = Color.FromArgb(220, 224, 248),
                BaseColor = Color.FromArgb(52, 35, 50),
                HoverColor = Color.FromArgb(77, 47, 68),
                BorderColor = Color.FromArgb(78, 74, 126)
            };
            btnDefault.Click += (s, e) => ResetWindowsDefault();
            Controls.Add(btnDefault);

            _statusPanel = new Panel
            {
                Location = new Point(22, 382),
                Size = new Size(452, 68),
                BackColor = Color.FromArgb(47, 31, 44)
            };
            _statusPanel.Paint += (s, e) =>
            {
                using (var pen = new Pen(Color.FromArgb(106, 65, 81), 1))
                    e.Graphics.DrawRectangle(pen, 0, 0, _statusPanel.Width - 1, _statusPanel.Height - 1);
            };
            Controls.Add(_statusPanel);

            _lblStatus = new Label
            {
                Text = "就绪：请选择上方任意尺寸，点击即刻切换体验！\n（奶油金猫耳 · Gemini Yemao Illustrated Cursors）",
                Location = new Point(12, 10),
                Size = new Size(428, 48),
                Font = new Font("Microsoft YaHei UI", 8.9f),
                ForeColor = Color.FromArgb(196, 202, 240),
                TextAlign = ContentAlignment.MiddleCenter
            };
            _statusPanel.Controls.Add(_lblStatus);
        }

        private void SetStatus(string msg, bool success)
        {
            _lblStatus.Text = msg;
            _lblStatus.ForeColor = success ? Color.FromArgb(162, 240, 212) : Color.FromArgb(255, 196, 182);
            _statusPanel.BackColor = success ? Color.FromArgb(26, 48, 56) : Color.FromArgb(52, 32, 48);
        }

        private void BackupIfNeeded()
        {
            Directory.CreateDirectory(_installRoot);
            if (File.Exists(_backupFile)) return;
            var lines = new List<string>();
            using (var key = Registry.CurrentUser.OpenSubKey(@"Control Panel\Cursors", false))
            {
                if (key != null)
                {
                    lines.Add("DEFAULT_SCHEME=" + (key.GetValue("") ?? ""));
                    lines.Add("SCHEME_SOURCE=" + (key.GetValue("Scheme Source") ?? ""));
                    lines.Add("CURSOR_BASE_SIZE=" + (key.GetValue("CursorBaseSize") ?? ""));
                    foreach (var rk in RegKeys)
                    {
                        var val = key.GetValue(rk, "", RegistryValueOptions.DoNotExpandEnvironmentNames) as string ?? "";
                        lines.Add(rk + "=" + val);
                    }
                }
            }
            File.WriteAllLines(_backupFile, lines, Encoding.UTF8);
        }

        private void ExtractSize(int size, string destDir)
        {
            Directory.CreateDirectory(destDir);
            string prefix = size + "x" + size + "/";
            using (var stream = Assembly.GetExecutingAssembly().GetManifestResourceStream("payload.zip"))
            {
                if (stream == null) throw new Exception("内置光标资源缺失");
                using (var zip = new ZipArchive(stream, ZipArchiveMode.Read))
                {
                    foreach (var entry in zip.Entries)
                    {
                        if (entry.FullName.StartsWith(prefix, StringComparison.OrdinalIgnoreCase) && entry.Name.EndsWith(".ani", StringComparison.OrdinalIgnoreCase))
                        {
                            string outPath = Path.Combine(destDir, entry.Name);
                            using (var es = entry.Open())
                            using (var fs = new FileStream(outPath, FileMode.Create, FileAccess.Write))
                            {
                                es.CopyTo(fs);
                            }
                        }
                    }
                }
            }
        }

        private void InstallSize(int size)
        {
            try
            {
                BackupIfNeeded();
                string destDir = Path.Combine(_installRoot, size + "x" + size);
                ExtractSize(size, destDir);

                string schemeName = string.Format("Gemini Yemao Illustrated ({0}x{0})", size);
                var schemeList = new List<string>();

                using (var key = Registry.CurrentUser.CreateSubKey(@"Control Panel\Cursors"))
                {
                    key.SetValue("", schemeName, RegistryValueKind.String);
                    key.SetValue("Scheme Source", 1, RegistryValueKind.DWord);
                    key.SetValue("CursorBaseSize", size, RegistryValueKind.DWord);
                    for (int i = 0; i < RegKeys.Length; i++)
                    {
                        string fullPath = Path.Combine(destDir, AniFiles[i]);
                        key.SetValue(RegKeys[i], fullPath, RegistryValueKind.ExpandString);
                        schemeList.Add(fullPath);
                    }
                }
                using (var schemes = Registry.CurrentUser.CreateSubKey(@"Control Panel\Cursors\Schemes"))
                {
                    schemes.SetValue(schemeName, string.Join(",", schemeList), RegistryValueKind.ExpandString);
                }

                if (!Native.SystemParametersInfo(Native.SPI_SETCURSORS, 0, IntPtr.Zero, Native.SPIF_UPDATEINIFILE | Native.SPIF_SENDCHANGE))
                    throw new InvalidOperationException("方案已写入。请在「鼠标属性 → 指针」重新选择方案并点应用。");
                SetStatus(
                    string.Format("✅ 已成功切换为 Gemini Yemao {0}×{0}px 动态像素指针！\n现在晃动鼠标即可看到效果，关掉窗口后也会永久保留。", size),
                    true
                );
            }
            catch (Exception ex)
            {
                SetStatus("安装失败：" + ex.Message, false);
            }
        }

        private void RestoreBackup()
        {
            try
            {
                if (!File.Exists(_backupFile))
                {
                    SetStatus("尚未找到旧指针备份（首次安装 Gemini Yemao时会自动创建备份）。", false);
                    return;
                }
                var dict = new Dictionary<string, string>();
                foreach (var line in File.ReadAllLines(_backupFile, Encoding.UTF8))
                {
                    int idx = line.IndexOf('=');
                    if (idx > 0) dict[line.Substring(0, idx)] = line.Substring(idx + 1);
                }
                using (var key = Registry.CurrentUser.CreateSubKey(@"Control Panel\Cursors"))
                {
                    if (dict.ContainsKey("DEFAULT_SCHEME"))
                        key.SetValue("", dict["DEFAULT_SCHEME"], RegistryValueKind.String);
                    string schemeSource;
                    int schemeValue;
                    if (dict.TryGetValue("SCHEME_SOURCE", out schemeSource) && int.TryParse(schemeSource, out schemeValue))
                        key.SetValue("Scheme Source", schemeValue, RegistryValueKind.DWord);
                    else
                        key.DeleteValue("Scheme Source", false);
                    string baseSize;
                    int size;
                    if (dict.TryGetValue("CURSOR_BASE_SIZE", out baseSize))
                    {
                        if (int.TryParse(baseSize, out size))
                            key.SetValue("CursorBaseSize", size, RegistryValueKind.DWord);
                        else
                            key.DeleteValue("CursorBaseSize", false);
                    }
                    foreach (var rk in RegKeys)
                    {
                        string v = dict.ContainsKey(rk) ? dict[rk] : "";
                        key.SetValue(rk, v, RegistryValueKind.ExpandString);
                    }
                }
                if (!Native.SystemParametersInfo(Native.SPI_SETCURSORS, 0, IntPtr.Zero, Native.SPIF_UPDATEINIFILE | Native.SPIF_SENDCHANGE))
                    throw new InvalidOperationException("方案已写入。请在「鼠标属性 → 指针」重新选择方案并点应用。");
                SetStatus("✅ 已还原为你安装之前的原有鼠标指针！", true);
            }
            catch (Exception ex)
            {
                SetStatus("还原失败：" + ex.Message, false);
            }
        }

        private void ResetWindowsDefault()
        {
            try
            {
                using (var key = Registry.CurrentUser.CreateSubKey(@"Control Panel\Cursors"))
                {
                    key.SetValue("", "", RegistryValueKind.String);
                    key.SetValue("Scheme Source", 0, RegistryValueKind.DWord);
                    key.SetValue("CursorBaseSize", 32, RegistryValueKind.DWord);
                    foreach (var rk in RegKeys)
                    {
                        key.SetValue(rk, "", RegistryValueKind.ExpandString);
                    }
                }
                if (!Native.SystemParametersInfo(Native.SPI_SETCURSORS, 0, IntPtr.Zero, Native.SPIF_UPDATEINIFILE | Native.SPIF_SENDCHANGE))
                    throw new InvalidOperationException("方案已写入。请在「鼠标属性 → 指针」重新选择方案并点应用。");
                SetStatus("✅ 已恢复为 Windows 系统默认鼠标指针！", true);
            }
            catch (Exception ex)
            {
                SetStatus("恢复默认失败：" + ex.Message, false);
            }
        }

        protected override void Dispose(bool disposing)
        {
            if (disposing)
            {
                if (_animTimer != null) _animTimer.Dispose();
                foreach (var b in _previewFrames) b.Dispose();
            }
            base.Dispose(disposing);
        }

        [STAThread]
        static void Main()
        {
            try { Native.SetProcessDPIAware(); } catch { }
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            Application.Run(new MainForm());
        }
    }
}
