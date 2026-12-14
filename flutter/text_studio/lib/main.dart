import 'dart:math' as math;
import 'package:flutter/material.dart';

void main() => runApp(const TextStudioApp());

class TextStudioApp extends StatelessWidget {
  const TextStudioApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'NEXUS Text Studio',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        brightness: Brightness.dark,
        scaffoldBackgroundColor: const Color(0xFF090914),
        colorScheme: ColorScheme.fromSeed(
          seedColor: const Color(0xFF8B5CF6),
          brightness: Brightness.dark,
        ),
        useMaterial3: true,
      ),
      home: const TextStudioScreen(),
    );
  }
}

class TextLayer {
  TextLayer({
    required this.id,
    required this.text,
    this.position = const Offset(0.5, 0.5),
    this.scale = 1,
    this.rotation = 0,
    this.color = Colors.white,
    this.fontSize = 34,
    this.glow = true,
    this.shadow = true,
    this.bold = true,
    this.fontFamily = "Arial",
    this.opacity = 1,
    this.letterSpacing = 1.2,
  });

  final String id;
  String text;
  Offset position;
  double scale;
  double rotation;
  Color color;
  double fontSize;
  bool glow;
  bool shadow;
  bool bold;
  String fontFamily;
  double opacity;
  double letterSpacing;
}

class TextStudioScreen extends StatefulWidget {
  const TextStudioScreen({super.key});

  @override
  State<TextStudioScreen> createState() => _TextStudioScreenState();
}

class _TextStudioScreenState extends State<TextStudioScreen> {
  final List<TextLayer> _layers = [
    TextLayer(id: 'headline', text: 'MAKE IT\nUNFORGETTABLE'),
  ];
  final TextEditingController _textController = TextEditingController();
  String _selectedId = 'headline';
  Color _canvasStart = const Color(0xFF151A3A);
  Color _canvasEnd = const Color(0xFF3B1C50);
  Offset _gestureStart = Offset.zero;
  Offset _layerStart = Offset.zero;
  double _scaleStart = 1;
  double _rotationStart = 0;
  bool _animatePreview = false;

  TextLayer? get _selected {
    for (final layer in _layers) {
      if (layer.id == _selectedId) return layer;
    }
    return null;
  }

  @override
  void dispose() {
    _textController.dispose();
    super.dispose();
  }

  void _addText() {
    final id = DateTime.now().microsecondsSinceEpoch.toString();
    setState(() {
      _layers.add(TextLayer(
        id: id,
        text: 'NEW TEXT',
        position: const Offset(0.5, 0.65),
        color: const Color(0xFF8BE9FD),
      ));
      _selectedId = id;
    });
    _editSelectedText();
  }

  Future<void> _editSelectedText() async {
    final layer = _selected;
    if (layer == null) return;
    _textController.text = layer.text;
    final value = await showDialog<String>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Edit text layer'),
        content: TextField(
          controller: _textController,
          autofocus: true,
          maxLines: 3,
          decoration: const InputDecoration(
            hintText: 'Type your text',
            border: OutlineInputBorder(),
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: const Text('Cancel'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(context, _textController.text),
            child: const Text('Apply'),
          ),
        ],
      ),
    );
    if (value != null && mounted) {
      setState(() => layer.text = value.trim().isEmpty ? 'TEXT' : value);
    }
  }

  void _selectColor(Color color) {
    final layer = _selected;
    if (layer == null) return;
    setState(() => layer.color = color);
  }

  void _startGesture(ScaleStartDetails details, TextLayer layer) {
    _gestureStart = details.focalPoint;
    _layerStart = layer.position;
    _scaleStart = layer.scale;
    _rotationStart = layer.rotation;
  }

  void _updateGesture(ScaleUpdateDetails details, TextLayer layer, Size size) {
    final delta = details.focalPoint - _gestureStart;
    setState(() {
      layer.position = Offset(
        (_layerStart.dx + delta.dx / size.width).clamp(0.04, 0.96).toDouble(),
        (_layerStart.dy + delta.dy / size.height).clamp(0.08, 0.92).toDouble(),
      );
      layer.scale = (_scaleStart * details.scale).clamp(0.35, 3.5).toDouble();
      layer.rotation = _rotationStart + details.rotation;
    });
  }

  Widget _renderLayer(TextLayer layer, Size size) {
    final isSelected = layer.id == _selectedId;
    final shadows = <Shadow>[];
    if (layer.glow) {
      shadows.addAll([
        Shadow(color: layer.color.withOpacity(.78), blurRadius: 15),
        Shadow(color: layer.color.withOpacity(.42), blurRadius: 28),
      ]);
    }
    if (layer.shadow) {
      shadows.add(const Shadow(
        color: Color(0x99000000),
        blurRadius: 8,
        offset: Offset(2, 4),
      ));
    }

    return Positioned(
      left: layer.position.dx * size.width,
      top: layer.position.dy * size.height,
      child: GestureDetector(
        behavior: HitTestBehavior.translucent,
        onTap: () => setState(() => _selectedId = layer.id),
        onDoubleTap: () {
          setState(() => _selectedId = layer.id);
          _editSelectedText();
        },
        onScaleStart: (details) {
          setState(() => _selectedId = layer.id);
          _startGesture(details, layer);
        },
        onScaleUpdate: (details) => _updateGesture(details, layer, size),
        child: Transform.translate(
          offset: const Offset(-0.5, -0.5),
          child: Transform.rotate(
            angle: layer.rotation,
            child: AnimatedScale(
              scale: _animatePreview && isSelected ? 1.035 : 1,
              duration: const Duration(milliseconds: 420),
              curve: Curves.easeInOut,
              child: Container(
                padding: const EdgeInsets.all(7),
                decoration: isSelected
                    ? BoxDecoration(
                        border: Border.all(
                          color: const Color(0xFF9B7BFF),
                          width: 1,
                        ),
                        borderRadius: BorderRadius.circular(8),
                      )
                    : null,
                child: Transform.scale(
                  scale: layer.scale,
                  child: Text(
                    layer.text,
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      color: layer.color.withOpacity(layer.opacity),
                      fontFamily: layer.fontFamily,
                      fontSize: layer.fontSize,
                      fontWeight:
                          layer.bold ? FontWeight.w900 : FontWeight.w500,
                      height: 1.02,
                      letterSpacing: layer.letterSpacing,
                      shadows: shadows,
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildCanvas() {
    return AspectRatio(
      aspectRatio: 16 / 9,
      child: LayoutBuilder(
        builder: (context, constraints) {
          final size = Size(constraints.maxWidth, constraints.maxHeight);
          return ClipRRect(
            borderRadius: BorderRadius.circular(18),
            child: Stack(
              clipBehavior: Clip.hardEdge,
              children: [
                Positioned.fill(
                  child: DecoratedBox(
                    decoration: BoxDecoration(
                      gradient: LinearGradient(
                        begin: Alignment.topLeft,
                        end: Alignment.bottomRight,
                        colors: [_canvasStart, _canvasEnd],
                      ),
                    ),
                    child: CustomPaint(painter: _CanvasTexturePainter()),
                  ),
                ),
                for (final layer in _layers) _renderLayer(layer, size),
                Positioned(
                  left: 12,
                  bottom: 10,
                  child: DecoratedBox(
                    decoration: BoxDecoration(
                      color: Colors.black.withOpacity(.28),
                      borderRadius: BorderRadius.circular(7),
                    ),
                    child: const Padding(
                      padding: EdgeInsets.symmetric(horizontal: 8, vertical: 5),
                      child: Text(
                        'PREVIEW  ·  16:9',
                        style: TextStyle(
                          fontSize: 9,
                          letterSpacing: 1.3,
                          color: Colors.white70,
                        ),
                      ),
                    ),
                  ),
                ),
              ],
            ),
          );
        },
      ),
    );
  }

  Widget _toolButton(
    String label,
    IconData icon,
    VoidCallback onPressed, {
    bool active = false,
  }) {
    return InkWell(
      borderRadius: BorderRadius.circular(12),
      onTap: onPressed,
      child: Container(
        width: 76,
        padding: const EdgeInsets.symmetric(vertical: 11, horizontal: 7),
        decoration: BoxDecoration(
          color: active
              ? const Color(0xFF6D4ACD).withOpacity(.22)
              : const Color(0xFF17172A),
          borderRadius: BorderRadius.circular(12),
          border: Border.all(
            color: active ? const Color(0xFF8B6BEA) : Colors.white12,
          ),
        ),
        child: Column(
          children: [
            Icon(icon, size: 19),
            const SizedBox(height: 6),
            Text(label, style: const TextStyle(fontSize: 10)),
          ],
        ),
      ),
    );
  }

  Widget _colorDot(Color color) => GestureDetector(
        onTap: () => _selectColor(color),
        child: Container(
          width: 29,
          height: 29,
          decoration: BoxDecoration(
            color: color,
            shape: BoxShape.circle,
            border: Border.all(color: Colors.white54, width: 1),
          ),
        ),
      );

  @override
  Widget build(BuildContext context) {
    final selected = _selected;
    return Scaffold(
      appBar: AppBar(
        title: const Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('TEXT STUDIO', style: TextStyle(fontSize: 14, letterSpacing: 1.5)),
            Text('NEXUS CREATIVE TOOLS',
                style: TextStyle(fontSize: 9, color: Colors.white54)),
          ],
        ),
        actions: [
          IconButton(
            tooltip: 'Add text',
            onPressed: _addText,
            icon: const Icon(Icons.add),
          ),
          IconButton(
            tooltip: 'Preview motion',
            onPressed: () => setState(() => _animatePreview = !_animatePreview),
            icon: Icon(_animatePreview ? Icons.pause : Icons.play_arrow),
          ),
          const SizedBox(width: 8),
        ],
      ),
      body: SafeArea(
        child: Column(
          children: [
            Expanded(
              child: SingleChildScrollView(
                padding: const EdgeInsets.fromLTRB(14, 12, 14, 16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        const Expanded(
                          child: Text(
                            'Your composition',
                            style: TextStyle(fontSize: 17, fontWeight: FontWeight.w800),
                          ),
                        ),
                        Text('${_layers.length} layers',
                            style: const TextStyle(color: Colors.white54, fontSize: 11)),
                      ],
                    ),
                    const SizedBox(height: 12),
                    _buildCanvas(),
                    const SizedBox(height: 18),
                    Row(
                      children: [
                        const Expanded(
                          child: Text('Text layers',
                              style: TextStyle(fontWeight: FontWeight.w700)),
                        ),
                        TextButton.icon(
                          onPressed: _addText,
                          icon: const Icon(Icons.add, size: 16),
                          label: const Text('Add text'),
                        ),
                      ],
                    ),
                    SizedBox(
                      height: 58,
                      child: ListView.separated(
                        scrollDirection: Axis.horizontal,
                        itemCount: _layers.length,
                        separatorBuilder: (_, __) => const SizedBox(width: 8),
                        itemBuilder: (context, index) {
                          final layer = _layers[index];
                          final active = layer.id == _selectedId;
                          return InkWell(
                            onTap: () => setState(() => _selectedId = layer.id),
                            onLongPress: () => setState(() {
                              _layers.removeAt(index);
                              if (_selectedId == layer.id) {
                                _selectedId = _layers.isEmpty ? '' : _layers.last.id;
                              }
                            }),
                            borderRadius: BorderRadius.circular(10),
                            child: Container(
                              width: 150,
                              padding: const EdgeInsets.all(10),
                              decoration: BoxDecoration(
                                color: active
                                    ? const Color(0xFF30244D)
                                    : const Color(0xFF17172A),
                                borderRadius: BorderRadius.circular(10),
                                border: Border.all(
                                  color: active ? const Color(0xFF8B6BEA) : Colors.white10,
                                ),
                              ),
                              child: Row(
                                children: [
                                  const Icon(Icons.title, size: 17, color: Color(0xFFB8A1FF)),
                                  const SizedBox(width: 7),
                                  Expanded(
                                    child: Text(layer.text.replaceAll('\n', ' '),
                                        maxLines: 1, overflow: TextOverflow.ellipsis,
                                        style: const TextStyle(fontSize: 10)),
                                  ),
                                ],
                              ),
                            ),
                          );
                        },
                      ),
                    ),
                    const SizedBox(height: 18),
                    if (selected != null) ...[
                      Row(
                        children: [
                          const Expanded(
                            child: Text('Selected text',
                                style: TextStyle(fontWeight: FontWeight.w700)),
                          ),
                          TextButton(
                            onPressed: _editSelectedText,
                            child: const Text('Edit text'),
                          ),
                        ],
                      ),
                      Wrap(
                        spacing: 10,
                        runSpacing: 10,
                        children: [
                          _colorDot(Colors.white),
                          _colorDot(const Color(0xFF8BE9FD)),
                          _colorDot(const Color(0xFFFFC078)),
                          _colorDot(const Color(0xFFFF8FC7)),
                          _colorDot(const Color(0xFFB8A1FF)),
                          _colorDot(const Color(0xFFB7F7C8)),
                        ],
                      ),
                      const SizedBox(height: 12),
                      Wrap(
                        spacing: 8,
                        runSpacing: 8,
                        children: [
                          FilterChip(
                            label: const Text('Glow'),
                            selected: selected.glow,
                            onSelected: (value) => setState(() => selected.glow = value),
                          ),
                          FilterChip(
                            label: const Text('Drop shadow'),
                            selected: selected.shadow,
                            onSelected: (value) => setState(() => selected.shadow = value),
                          ),
                          FilterChip(
                            label: const Text('Bold'),
                            selected: selected.bold,
                            onSelected: (value) => setState(() => selected.bold = value),
                          ),
                        ],
                      ),
                      Row(
                        children: [
                          const Text('Size', style: TextStyle(fontSize: 11, color: Colors.white60)),
                          Expanded(
                            child: Slider(
                              min: 16,
                              max: 72,
                              value: selected.fontSize.clamp(16, 72).toDouble(),
                              onChanged: (value) => setState(() => selected.fontSize = value),
                            ),
                          ),
                          Text('${selected.fontSize.round()}',
                              style: const TextStyle(fontSize: 11)),
                        ],
                      ),
                      Row(
                        children: [
                          const Text('Rotation', style: TextStyle(fontSize: 11, color: Colors.white60)),
                          Expanded(
                            child: Slider(
                              min: -math.pi,
                              max: math.pi,
                              value: selected.rotation.clamp(-math.pi, math.pi).toDouble(),
                              onChanged: (value) => setState(() => selected.rotation = value),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 8),
                      DropdownButtonFormField<String>(
                        value: selected.fontFamily,
                        decoration: const InputDecoration(
                          labelText: 'Font family',
                          border: OutlineInputBorder(),
                          isDense: true,
                        ),
                        items: const [
                          DropdownMenuItem(value: 'Arial', child: Text('Arial')),
                          DropdownMenuItem(value: 'Georgia', child: Text('Georgia')),
                          DropdownMenuItem(value: 'Times New Roman', child: Text('Times New Roman')),
                          DropdownMenuItem(value: 'Courier New', child: Text('Courier New')),
                          DropdownMenuItem(value: 'Verdana', child: Text('Verdana')),
                        ],
                        onChanged: (value) {
                          if (value != null) setState(() => selected.fontFamily = value);
                        },
                      ),
                      Row(
                        children: [
                          const Text('Opacity', style: TextStyle(fontSize: 11, color: Colors.white60)),
                          Expanded(
                            child: Slider(
                              min: 0.1,
                              max: 1,
                              value: selected.opacity.clamp(0.1, 1).toDouble(),
                              onChanged: (value) => setState(() => selected.opacity = value),
                            ),
                          ),
                          Text('${(selected.opacity * 100).round()}%',
                              style: const TextStyle(fontSize: 11)),
                        ],
                      ),
                      Row(
                        children: [
                          const Text('Spacing', style: TextStyle(fontSize: 11, color: Colors.white60)),
                          Expanded(
                            child: Slider(
                              min: -1,
                              max: 8,
                              value: selected.letterSpacing.clamp(-1, 8).toDouble(),
                              onChanged: (value) => setState(() => selected.letterSpacing = value),
                            ),
                          ),
                        ],
                      ),
                      Align(
                        alignment: Alignment.centerRight,
                        child: TextButton.icon(
                          onPressed: () => setState(() {
                            _layers.removeWhere((layer) => layer.id == selected.id);
                            _selectedId = _layers.isEmpty ? '' : _layers.last.id;
                          }),
                          icon: const Icon(Icons.delete_outline, size: 17),
                          label: const Text('Delete layer'),
                        ),
                      ),
                    ],
                    const SizedBox(height: 12),
                    const Text('Canvas backgrounds',
                        style: TextStyle(fontWeight: FontWeight.w700)),
                    const SizedBox(height: 10),
                    Wrap(
                      spacing: 9,
                      children: [
                        _backgroundChoice(const Color(0xFF151A3A), const Color(0xFF3B1C50)),
                        _backgroundChoice(const Color(0xFF092B3D), const Color(0xFF125A68)),
                        _backgroundChoice(const Color(0xFF39211F), const Color(0xFF8A3D56)),
                        _backgroundChoice(const Color(0xFF172B24), const Color(0xFF276C58)),
                      ],
                    ),
                    const SizedBox(height: 16),
                    Text(
                      'Tip: drag a text layer to move it, pinch to resize, and rotate with two fingers. Double-tap a layer to edit its wording. Long-press a layer chip to remove it.',
                      style: TextStyle(fontSize: 11, color: Colors.white.withOpacity(.48), height: 1.5),
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _backgroundChoice(Color start, Color end) => GestureDetector(
        onTap: () => setState(() {
          _canvasStart = start;
          _canvasEnd = end;
        }),
        child: Container(
          width: 48,
          height: 32,
          decoration: BoxDecoration(
            gradient: LinearGradient(colors: [start, end]),
            borderRadius: BorderRadius.circular(8),
            border: Border.all(color: Colors.white38),
          ),
        ),
      );
}

class _CanvasTexturePainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()..color = Colors.white.withOpacity(.035);
    for (var i = 0; i < 9; i++) {
      final x = (i * 47.0) % size.width;
      final y = (i * 29.0) % size.height;
      canvas.drawCircle(Offset(x, y), 18 + (i % 3) * 8, paint);
    }
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}
