using System.Collections;
using System.Reflection;
using System.Text.Json;

namespace Trace.Harness;

static class SupportSource
{
    public static readonly string[] Names = ["ListNode", "TreeNode", "Node"];

    private const string ListNode = """
        public class ListNode {
            public int val;
            public ListNode next;
            public ListNode(int val = 0, ListNode next = null) { this.val = val; this.next = next; }
            public override string ToString() => "ListNode(" + val + ")";
        }
        """;

    private const string TreeNode = """
        public class TreeNode {
            public int val;
            public TreeNode left, right;
            public TreeNode(int val = 0, TreeNode left = null, TreeNode right = null) { this.val = val; this.left = left; this.right = right; }
            public override string ToString() => "TreeNode(" + val + ")";
        }
        """;

    private const string RandomNode = """
        public class Node {
            public int val;
            public Node next, random;
            public Node(int val = 0, Node next = null, Node random = null) { this.val = val; this.next = next; this.random = random; }
            public override string ToString() => "Node(" + val + ")";
        }
        """;

    private const string GraphNode = """
        public class Node {
            public int val;
            public IList<Node> neighbors;
            public Node(int val = 0, IList<Node> neighbors = null) { this.val = val; this.neighbors = neighbors ?? new List<Node>(); }
            public override string ToString() => "Node(" + val + ")";
        }
        """;

    public static string For(IReadOnlyList<string> support, Func<string, bool> declared)
    {
        var code = new System.Text.StringBuilder();
        foreach (string name in support)
        {
            (string type, string source) = name switch
            {
                "ListNode" => ("ListNode", ListNode),
                "TreeNode" => ("TreeNode", TreeNode),
                "RandomNode" => ("Node", RandomNode),
                "GraphNode" => ("Node", GraphNode),
                _ => (null, null),
            };
            if (type != null && !declared(type)) code.AppendLine(source);
        }
        return code.ToString();
    }
}

sealed class NodeType
{
    private readonly ConstructorInfo constructor;
    private readonly object[] defaults;
    private readonly Dictionary<string, Member> members = [];

    public Type Type { get; }

    public NodeType(Type type)
    {
        Type = type;
        foreach (string name in new[] { "val", "next", "left", "right", "random", "neighbors" })
        {
            Member member = Member.Find(type, name);
            if (member != null) members[name] = member;
        }
        (constructor, defaults) = FindConstructor(type);
    }

    public bool Has(string name) => members.ContainsKey(name);

    public object Get(object node, string name) => members.TryGetValue(name, out Member m) ? m.Get(node) : null;

    public void Set(object node, string name, object value)
    {
        if (!members.TryGetValue(name, out Member member)) throw new InvalidInput($"{Type.Name} needs a field named {name}");
        member.Set(node, value);
    }

    public Type MemberType(string name) => members.TryGetValue(name, out Member m) ? m.Type : null;

    public object Create(long value)
    {
        if (constructor == null) throw new InvalidInput($"{Type.Name} needs a constructor taking a value");
        object[] args = (object[])defaults.Clone();
        if (args.Length > 0) args[0] = Values.Number(value, constructor.GetParameters()[0].ParameterType);
        object node = constructor.Invoke(BindingFlags.DoNotWrapExceptions, null, args, null);
        if (args.Length == 0) Set(node, "val", Values.Number(value, MemberType("val") ?? typeof(int)));
        return node;
    }

    private static (ConstructorInfo, object[]) FindConstructor(Type type)
    {
        const BindingFlags flags = BindingFlags.Public | BindingFlags.NonPublic | BindingFlags.Instance;
        foreach (ConstructorInfo c in type.GetConstructors(flags).OrderBy(c => c.GetParameters().Length == 1 ? 0 : 1))
        {
            ParameterInfo[] ps = c.GetParameters();
            if (ps.Length == 0 || !Values.IsNumber(ps[0].ParameterType) || !ps.Skip(1).All(p => p.HasDefaultValue)) continue;
            return (c, ps.Select(p => p.HasDefaultValue ? p.DefaultValue : null).ToArray());
        }
        ConstructorInfo empty = type.GetConstructor(flags, Type.EmptyTypes);
        return empty == null ? (null, []) : (empty, []);
    }

    private sealed class Member
    {
        private readonly FieldInfo fieldInfo;
        private readonly PropertyInfo propertyInfo;

        private Member(FieldInfo fieldInfo, PropertyInfo propertyInfo)
        {
            this.fieldInfo = fieldInfo;
            this.propertyInfo = propertyInfo;
        }

        public Type Type => fieldInfo?.FieldType ?? propertyInfo.PropertyType;

        public static Member Find(Type type, string name)
        {
            const BindingFlags flags = BindingFlags.Public | BindingFlags.NonPublic | BindingFlags.Instance;
            string pascal = char.ToUpperInvariant(name[0]) + name[1..];
            FieldInfo field = type.GetField(name, flags) ?? type.GetField(pascal, flags);
            if (field != null) return new Member(field, null);
            PropertyInfo property = type.GetProperty(name, flags) ?? type.GetProperty(pascal, flags);
            return property != null && property.CanRead ? new Member(null, property) : null;
        }

        public object Get(object node) => fieldInfo != null ? fieldInfo.GetValue(node) : propertyInfo.GetValue(node);

        public void Set(object node, object value)
        {
            if (fieldInfo != null) fieldInfo.SetValue(node, value);
            else if (propertyInfo.CanWrite) propertyInfo.SetValue(node, value);
            else throw new InvalidInput($"{propertyInfo.DeclaringType?.Name}.{propertyInfo.Name} cannot be set");
        }
    }
}

sealed class Nodes
{
    public const int MaxNodes = 1_000_000;
    private const int ReachLimit = 200_000;
    private const int GraphLimit = 10_000;

    private readonly Dictionary<Type, NodeType> types = [];
    private readonly bool randomList;

    public Nodes(Assembly assembly, IReadOnlyList<string> support)
    {
        randomList = support.Contains("RandomNode");
        foreach (Type type in assembly.GetTypes())
        {
            if (!type.IsNested && SupportSource.Names.Contains(type.Name) && type.IsClass) types[type] = new NodeType(type);
        }
    }

    public bool IsNode(Type type) => type != null && types.ContainsKey(type);

    public bool IsNode(object value) => value != null && types.ContainsKey(value.GetType());

    public NodeType Of(Type type) => types[type];

    public object Build(Type type, JsonElement value)
    {
        NodeType node = types[type];
        List<JsonElement> items = Values.Items(value, type.Name);
        return type.Name switch
        {
            "ListNode" => BuildList(node, items),
            "TreeNode" => BuildTree(node, items),
            _ => randomList ? BuildRandomList(node, items) : BuildGraph(node, items),
        };
    }

    private static object BuildList(NodeType type, List<JsonElement> values)
    {
        object head = null;
        object tail = null;
        foreach (JsonElement value in values)
        {
            object node = type.Create(value.GetInt64());
            if (head == null) head = node;
            else type.Set(tail, "next", node);
            tail = node;
        }
        return head;
    }

    private static object BuildTree(NodeType type, List<JsonElement> values)
    {
        if (values.Count == 0 || values[0].ValueKind == JsonValueKind.Null) return null;
        object root = type.Create(values[0].GetInt64());
        var queue = new Queue<object>();
        queue.Enqueue(root);
        int k = 1;
        while (queue.Count > 0 && k < values.Count)
        {
            object parent = queue.Dequeue();
            foreach (string side in new[] { "left", "right" })
            {
                if (k < values.Count && values[k].ValueKind != JsonValueKind.Null)
                {
                    object child = type.Create(values[k].GetInt64());
                    type.Set(parent, side, child);
                    queue.Enqueue(child);
                }
                k++;
            }
        }
        return root;
    }

    private static object BuildRandomList(NodeType type, List<JsonElement> values)
    {
        List<object> nodes = values.Select(v => type.Create(Values.Items(v, "Node")[0].GetInt64())).ToList();
        for (int i = 0; i < nodes.Count; i++)
        {
            type.Set(nodes[i], "next", i + 1 < nodes.Count ? nodes[i + 1] : null);
            JsonElement target = Values.Items(values[i], "Node")[1];
            type.Set(nodes[i], "random", target.ValueKind == JsonValueKind.Null ? null : nodes[target.GetInt32()]);
        }
        return nodes.Count > 0 ? nodes[0] : null;
    }

    private static object BuildGraph(NodeType type, List<JsonElement> adjacency)
    {
        if (adjacency.Count == 0) return null;
        List<object> nodes = Enumerable.Range(1, adjacency.Count).Select(v => type.Create(v)).ToList();
        Type listType = type.MemberType("neighbors") ?? typeof(IList<>).MakeGenericType(type.Type);
        for (int i = 0; i < nodes.Count; i++)
        {
            List<object> neighbors = Values.Items(adjacency[i], "Node").Select(v => nodes[v.GetInt32() - 1]).ToList();
            type.Set(nodes[i], "neighbors", Values.Collection(listType, type.Type, neighbors));
        }
        return nodes[0];
    }

    public void LinkCycle(object head, int position)
    {
        if (head == null || position < 0) return;
        NodeType type = types[head.GetType()];
        var nodes = new List<object>();
        for (object node = head; node != null; node = type.Get(node, "next")) nodes.Add(node);
        type.Set(nodes[^1], "next", nodes[position]);
    }

    public object FindInTree(object root, long value)
    {
        var stack = new Stack<object>();
        if (root != null) stack.Push(root);
        while (stack.Count > 0)
        {
            object node = stack.Pop();
            NodeType type = types[node.GetType()];
            if (Convert.ToInt64(type.Get(node, "val")) == value) return node;
            foreach (string side in new[] { "left", "right" })
            {
                if (type.Get(node, side) is { } child) stack.Push(child);
            }
        }
        throw new InvalidInput($"No node with value {value} in the tree");
    }

    public long Value(object node) => Convert.ToInt64(types[node.GetType()].Get(node, "val"));

    public void Write(Utf8JsonWriter writer, object node, Answers answers)
    {
        NodeType type = types[node.GetType()];
        if (type.Type.Name == "ListNode") WriteList(writer, node, type, answers);
        else if (type.Type.Name == "TreeNode") WriteTree(writer, node, answers);
        else if (type.Has("random")) WriteRandomList(writer, node, type);
        else if (type.Has("neighbors")) WriteGraph(writer, node);
        else writer.WriteStringValue(node.ToString());
    }

    private static void WriteList(Utf8JsonWriter writer, object head, NodeType type, Answers answers)
    {
        var seen = new HashSet<object>(ReferenceEqualityComparer.Instance);
        writer.WriteStartArray();
        for (object node = head; node != null && seen.Count < MaxNodes && seen.Add(node); node = type.Get(node, "next"))
        {
            answers.Write(writer, type.Get(node, "val"), 1);
        }
        writer.WriteEndArray();
    }

    private void WriteTree(Utf8JsonWriter writer, object root, Answers answers)
    {
        var nodes = new List<object> { root };
        for (int k = 0; k < nodes.Count && nodes.Count < MaxNodes; k++)
        {
            if (nodes[k] is not { } node) continue;
            NodeType type = types[node.GetType()];
            nodes.Add(type.Get(node, "left"));
            nodes.Add(type.Get(node, "right"));
        }
        int end = nodes.Count;
        while (end > 0 && nodes[end - 1] == null) end--;
        writer.WriteStartArray();
        for (int k = 0; k < end; k++)
        {
            if (nodes[k] == null) writer.WriteNullValue();
            else answers.Write(writer, types[nodes[k].GetType()].Get(nodes[k], "val"), 1);
        }
        writer.WriteEndArray();
    }

    private void WriteRandomList(Utf8JsonWriter writer, object head, NodeType type)
    {
        var index = new Dictionary<object, int>(ReferenceEqualityComparer.Instance);
        var nodes = new List<object>();
        for (object node = head; node != null && !index.ContainsKey(node) && nodes.Count < MaxNodes; node = type.Get(node, "next"))
        {
            index[node] = nodes.Count;
            nodes.Add(node);
        }
        writer.WriteStartArray();
        foreach (object node in nodes)
        {
            writer.WriteStartArray();
            writer.WriteNumberValue(Value(node));
            object target = type.Get(node, "random");
            if (target == null) writer.WriteNullValue();
            else writer.WriteNumberValue(index.GetValueOrDefault(target, -1));
            writer.WriteEndArray();
        }
        writer.WriteEndArray();
    }

    private void WriteGraph(Utf8JsonWriter writer, object start)
    {
        var byValue = new SortedDictionary<long, object>();
        var seen = new HashSet<object>(ReferenceEqualityComparer.Instance) { start };
        var queue = new Queue<object>([start]);
        while (queue.Count > 0 && byValue.Count < GraphLimit)
        {
            object node = queue.Dequeue();
            byValue[Value(node)] = node;
            foreach (object neighbor in Neighbors(node))
            {
                if (neighbor != null && seen.Add(neighbor)) queue.Enqueue(neighbor);
            }
        }
        writer.WriteStartArray();
        foreach (object node in byValue.Values)
        {
            writer.WriteStartArray();
            foreach (object neighbor in Neighbors(node)) writer.WriteNumberValue(neighbor == null ? 0 : Value(neighbor));
            writer.WriteEndArray();
        }
        writer.WriteEndArray();
    }

    private IEnumerable<object> Neighbors(object node) =>
        types[node.GetType()].Get(node, "neighbors") is IEnumerable list ? list.Cast<object>() : [];

    public bool SharesNodes(object answer, object original)
    {
        HashSet<object> before = Reachable(original);
        return Reachable(answer).Overlaps(before);
    }

    private HashSet<object> Reachable(object root)
    {
        var seen = new HashSet<object>(ReferenceEqualityComparer.Instance);
        var stack = new Stack<object>();
        if (IsNode(root)) stack.Push(root);
        while (stack.Count > 0 && seen.Count < ReachLimit)
        {
            object node = stack.Pop();
            if (!seen.Add(node)) continue;
            NodeType type = types[node.GetType()];
            foreach (string name in new[] { "next", "left", "right", "random" })
            {
                if (IsNode(type.Get(node, name))) stack.Push(type.Get(node, name));
            }
            foreach (object neighbor in type.Has("neighbors") ? Neighbors(node) : [])
            {
                if (IsNode(neighbor)) stack.Push(neighbor);
            }
        }
        return seen;
    }
}
